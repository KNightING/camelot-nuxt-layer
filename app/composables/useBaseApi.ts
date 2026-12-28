import type { AnyServerRouteMethod, FetchOptions, NuxtError, UseFetchOptions } from 'nuxt/app'
import type { $Fetch, FetchContext, FetchResponse, ResponseType } from 'ofetch'

/**
 * refresh token handler 回傳 true 代表刷新成功，false 代表刷新失敗（例如 refresh token 也過期了）
 */
export type RefreshTokenHandler = () => Promise<boolean>

/**
 * 判斷是否需要 refresh token 的自訂函式
 * 接收 response 物件，回傳 true 代表需要觸發 refresh token
 * 預設行為：判斷 response.status === 401
 *
 * @example
 * // 依據 response body 判斷
 * shouldRefreshToken: (response) => {
 *   return response.status === 401
 *     || response._data?.code === 'TOKEN_EXPIRED'
 * }
 */
export type ShouldRefreshTokenFn = (response: FetchResponse<any>) => boolean

const defaultShouldRefreshToken: ShouldRefreshTokenFn = response => response.status === 401

// ---- Token Refresh Lock ----
// 以 handler 函式參考作為 key，確保同一個 handler（同一個伺服器）的多個 API 同時收到需要 refresh 時，只觸發一次
// 不同 handler（不同伺服器）之間互不影響
const _refreshPromiseMap = new Map<RefreshTokenHandler, Promise<boolean>>()

const executeRefreshWithLock = async (handler: RefreshTokenHandler): Promise<boolean> => {
  const existing = _refreshPromiseMap.get(handler)
  if (existing) {
    // 同一個 handler 已經有 refresh 正在進行，等待它的結果
    return existing
  }

  const promise = handler()
    .finally(() => {
      _refreshPromiseMap.delete(handler)
    })

  _refreshPromiseMap.set(handler, promise)
  return promise
}

/** 內部訊號：token 已刷新，放棄這次回應並重送 */
class TokenRefreshedSignal extends Error {}

export type Url = string | Ref<string> | (() => string)

export enum ContentType {
  Json,
  MultiPartFormData,
}

export const useBasicToken = (account: string, pwd: string): string => {
  return btoa(`${account}:${pwd}`)
}

export type OnRequest = (context: FetchContext) => Promise<void> | void

export type OnResponse<R> = (context: FetchContext & {
  response: FetchResponse<R>
}) => Promise<void> | void

export type OnResponseError<R> = (context: FetchContext & {
  response: FetchResponse<R>
}) => Promise<void> | void

export const useBasicTokenRequest = (accountRef: MaybeRefOrGetter<string>, pwdRef: MaybeRefOrGetter<string>): OnRequest => {
  return ({ options }) => {
    const account = toValue(accountRef)
    const pwd = toValue(pwdRef)
    if (account.length <= 0 || pwd.length <= 0) {
      return
    }
    const token = useBasicToken(account, pwd)
    options.headers.set('Authorization', `Basic ${token}`)
  }
}

export const useBearerTokenRequest = (tokenRef: MaybeRefOrGetter<string>): OnRequest => {
  return ({ options }) => {
    const token = toValue(tokenRef)
    if (token.length <= 0) {
      return
    }
    options.headers.set('Authorization', `Bearer ${token}`)
  }
}

export const secureHeaderRequest: OnRequest = ({ options }) => {
  // 阻止瀏覽器探知檔案的 mime type
  options.headers.set('X-Content-Type-Options', 'nosniff')

  // 對 same-origin 的 URL 正常送出 Referer，但不對 cross-origin 送出
  options.headers.set('Referrer-Policy', 'same-origin')
}

export type ApiFetchOptions<
  DataT = any,
> = Omit<UseFetchOptions<DataT>, 'onRequest' | 'onRequestError' | 'onResponse' | 'onResponseError'> & {
  contentType?: ContentType
  /**
  * "default" 目前與 "clearNuxtData" 相同: 需先設定key
  */
  cachePolicy?: 'none' | 'cache'
  onRequests?: OnRequest[]
  onResponses?: OnResponse<DataT>[]
  onResponseErrors?: OnResponseError<DataT>[]
  addSecureHeaderRequest?: boolean
  transDateKeys?: string[]
  /**
   * 啟用自動 refresh token 機制
   * 當 shouldRefreshToken 條件成立時，會自動呼叫 refreshTokenHandler 刷新 token，
   * 並自動重新發送原始請求
   */
  autoRefreshToken?: boolean
  /**
   * refresh token 的實際處理函式
   * 回傳 true 代表刷新成功（token 已更新），false 代表刷新失敗
   * 需搭配 autoRefreshToken: true 使用
   */
  refreshTokenHandler?: RefreshTokenHandler
  /**
   * 自訂判斷是否需要 refresh token 的函式
   * 可依據 status code、response body 等任意條件判斷
   * 不設定則預設為 response.status === 401
   */
  shouldRefreshToken?: ShouldRefreshTokenFn
  /**
   * refresh retry 的最大次數，預設為 1
   */
  maxRefreshRetry?: number
}

/** ApiFetchOptions 比 useFetch 多出的選項 */
type ApiAddonOptions = Omit<ApiFetchOptions, keyof UseFetchOptions<any>>

type RequestHooks = {
  onRequest: OnRequest[]
  onResponse: OnResponse<any>[]
  onResponseError: OnResponseError<any>[]
}

/** 把 ApiFetchOptions 的攔截器選項整理成 ofetch 的攔截器陣列，useFetch 系列與 fetch() 共用 */
const createRequestHooks = (options: ApiAddonOptions): RequestHooks => {
  const onRequest: OnRequest[] = []
  if ((options.contentType ?? ContentType.Json) === ContentType.Json) {
    onRequest.push(({ options: requestOptions }) => {
      requestOptions.headers.set('Content-Type', 'application/json')
    })
  }
  if (options.addSecureHeaderRequest ?? true) {
    onRequest.push(secureHeaderRequest)
  }

  return {
    onRequest: [...onRequest, ...(options.onRequests ?? [])],
    onResponse: options.onResponses ?? [],
    onResponseError: options.onResponseErrors ?? [],
  }
}

/**
 * 包裝 $fetch：需要刷新且刷新成功時重送，最多 maxRefreshRetry 次
 *
 * 判斷放在第一個 onResponse：ofetch 收到錯誤狀態時會先執行 onResponse 再執行 onResponseError，
 * 在此拋出訊號，被放棄的那次回應就不會觸發其他攔截器；ignoreResponseError 模式也適用。
 */
const withTokenRefresh = (baseFetch: $Fetch, options: ApiAddonOptions, usedRetry = 0) => {
  const {
    autoRefreshToken, refreshTokenHandler, shouldRefreshToken = defaultShouldRefreshToken, maxRefreshRetry = 1,
  } = options

  const send = async <T>(
    request: Parameters<$Fetch>[0],
    fetchOptions: NonNullable<Parameters<$Fetch>[1]> = {},
    retryCount = usedRetry,
  ): Promise<T> => {
    if (!autoRefreshToken || !refreshTokenHandler) {
      return baseFetch<T, ResponseType>(request, fetchOptions) as Promise<T>
    }

    const refreshHook: OnResponse<any> = async ({ response }) => {
      if (retryCount >= maxRefreshRetry || !shouldRefreshToken(response)) return
      if (await executeRefreshWithLock(refreshTokenHandler)) throw new TokenRefreshedSignal()
    }

    try {
      return await baseFetch<T, ResponseType>(request, {
        ...fetchOptions,
        onResponse: [refreshHook, ...[fetchOptions.onResponse ?? []].flat()],
      }) as T
    }
    catch (error) {
      if (!(error instanceof TokenRefreshedSignal)) throw error
      return send<T>(request, fetchOptions, retryCount + 1)
    }
  }

  return <T>(request: Parameters<$Fetch>[0], fetchOptions?: Parameters<$Fetch>[1]) => send<T>(request, fetchOptions)
}

const reviveDatesByKeys = (obj: any, keys: string[]) => {
  if (!obj || typeof obj !== 'object') return

  for (const key of keys) {
    if (key in obj
      && (typeof obj[key] === 'string' || typeof obj[key] === 'number' || obj[key] instanceof Date)) {
      obj[key] = new Date(obj[key])
    }
  }
}

/** 設定 transDateKeys 時以日期還原取代 transform，否則沿用原本的 transform */
const resolveTransform = <DataT>({
  transDateKeys, transform,
}: ApiFetchOptions<DataT>): ApiFetchOptions<DataT>['transform'] => {
  if (!transDateKeys?.length) return transform

  return (response) => {
    for (const item of Array.isArray(response) ? response : [response]) {
      reviveDatesByKeys(item, transDateKeys)
    }
    return response
  }
}

const apiAddon = defineUseFetchAddon<ApiAddonOptions, {
  idle: ComputedRef<boolean>
  success: ComputedRef<boolean>
}>({
  setup(options) {
    const hooks = createRequestHooks(options)
    options.onRequest.push(...hooks.onRequest)
    options.onResponse.push(...hooks.onResponse)
    options.onResponseError.push(...hooks.onResponseError)

    // 與 Nuxt 的 useFetch 相同：SSR 以 useRequestFetch 轉送使用者的 cookie
    const baseFetch = options.$fetch ?? (import.meta.server ? useRequestFetch() : $fetch)
    // $fetch 的型別以路徑推導回應，包裝後的泛型函式無法對應，故在此邊界轉型；執行期簽章相同
    options.$fetch = withTokenRefresh(baseFetch as unknown as $Fetch, options) as unknown as typeof options.$fetch

    // 'none' 不設定，沿用 Nuxt 預設：只在 hydration 使用伺服器已取得的資料，避免瀏覽器重抓
    if (options.cachePolicy === 'cache' && !options.getCachedData) {
      options.getCachedData = key => useNuxtData(key).data.value ?? undefined
    }

    return ({ status }) => ({
      idle: computed(() => status.value === 'idle'),
      success: computed(() => status.value === 'success'),
    })
  },
})

/**
 * 支援 ApiFetchOptions 的 useFetch；一般情況請透過 useBaseApi 使用
 *
 * 必須具名匯出，Nuxt 才會在編譯時登記並注入 key
 */
export const useApiBaseFetch = createUseFetch({ addons: [apiAddon] })

const useApiFetch = <DataT>(
  url: Url,
  method: 'get' | 'post' | 'patch' | 'put' | 'delete',
  options: ApiFetchOptions<DataT> = {},
) => {
  const use = (coverOptions: ApiFetchOptions<DataT> = {}) => {
    // useFetch 以泛型逐呼叫點推導路徑與 method；DataT 與 method 在此皆為執行期才定的值，
    // 推導會停在尚未求值的條件型別，故依序明列：回應、錯誤、路徑、method、baseURL、_ReqT、_ResT、DataT
    return useApiBaseFetch<DataT, NuxtError<unknown>, string & {}, AnyServerRouteMethod, string, string, DataT, DataT>(
      url,
      {
        ...options,
        method,
        ...coverOptions,
        transform: coverOptions.transform ?? resolveTransform({
          ...options,
          ...coverOptions,
        }),
      },
    )
  }

  const useFetchBetter = (coverOptions: ApiFetchOptions<DataT> = {}) => {
    const {
      data, refresh, error, clear, status, idle, pending, success,
    } = use(coverOptions)

    return {
      data,
      refresh,
      error,
      clear,
      status,
      idle,
      pending,
      success,
    }
  }

  /**
   * Lazy for useFetchBetter
   *
   * No Watch
   * No Immediate
   * No Dedupe
   */
  const useLazyFetch = (coverOptions: ApiFetchOptions<DataT> = {}) => useFetchBetter({
    dedupe: 'defer',
    immediate: false,
    watch: false,
    server: false,
    ...coverOptions,
  })

  const fetch = async (coverOptions: FetchOptions = {}, _retryCount = 0, abortSignal?: AbortSignal): Promise<DataT> => {
    const transform = resolveTransform(options)

    // ApiFetchOptions 衍生自 useFetch 的選項型別，但此處餵給的是 $fetch(ofetch)，
    // 兩者對下列兩個欄位的接受範圍不同，需在邊界收斂：
    // 1. useFetch 的 cache 允許 false（停用 Nuxt payload 快取），$fetch 無對應值 → 收為 undefined
    const cacheOption = toValue(options.cache)
    // 2. dispatcher 在 useFetch 型別下是逐屬性可為 ref 的 ComputedOptions 包裝，
    //    toValue 只拆頂層，無法拆到內層；實際傳入的一律是 undici Dispatcher 實例。
    const dispatcherOption = toValue(options.dispatcher) as FetchOptions['dispatcher']

    // 回應型別由 DataT 決定，不需要 Nuxt $fetch 的路徑推導
    return withTokenRefresh($fetch as unknown as $Fetch, options, _retryCount)<DataT>(toValue(url), {
      method,
      baseURL: toValue(options.baseURL),
      headers: toValue(options.headers) as HeadersInit,
      query: toValue(options.query),
      body: toValue(options.body),
      credentials: toValue(options.credentials),
      mode: toValue(options.mode),
      redirect: toValue(options.redirect),
      referrer: toValue(options.referrer),
      referrerPolicy: toValue(options.referrerPolicy),
      agent: toValue(options.agent),
      cache: cacheOption === false ? undefined : cacheOption,
      keepalive: toValue(options.keepalive),
      signal: abortSignal,
      retry: toValue(options.retry),
      retryStatusCodes: isRef(options.retryStatusCodes) ? toValue(options.retryStatusCodes) : options.retryStatusCodes as number[],
      timeout: toValue(options.timeout),
      ignoreResponseError: toValue(options.ignoreResponseError),
      duplex: toValue(options.duplex),
      dispatcher: dispatcherOption,
      integrity: toValue(options.integrity),
      priority: toValue(options.priority),
      ...createRequestHooks(options),
      parseResponse: (text) => {
        const json = JSON.parse(text) as DataT
        return transform ? transform(json) : json
      },
      ...coverOptions,
    })
  }

  return {
    useFetch: use,
    useFetchBetter,
    useBFetch: useFetchBetter,
    useLazyFetch,
    useLFetch: useLazyFetch,
    fetch,
  }
}

export const useBaseApi = (baseOptions: ApiFetchOptions<any>) => {
  const get = <DataT>(url: Url, options?: ApiFetchOptions<DataT>) =>
    useApiFetch<DataT>(url, 'get', {
      ...baseOptions,
      ...(options ?? {}),
    })

  const post = <DataT>(url: Url, options?: ApiFetchOptions<DataT>) =>
    useApiFetch<DataT>(url, 'post', {
      ...baseOptions,
      ...(options ?? {}),
    })

  const put = <DataT>(url: Url, options?: ApiFetchOptions<DataT>) =>
    useApiFetch<DataT>(url, 'put', {
      ...baseOptions,
      ...(options ?? {}),
    })

  const patch = <DataT>(url: Url, options?: ApiFetchOptions<DataT>) =>
    useApiFetch<DataT>(url, 'patch', {
      ...baseOptions,
      ...(options ?? {}),
    })

  const del = <DataT>(url: Url, options?: ApiFetchOptions<DataT>) =>
    useApiFetch<DataT>(url, 'delete', {
      ...baseOptions,
      ...(options ?? {}),
    })

  return {
    get,
    post,
    patch,
    put,
    del,
  }
}

export class BaseApi {
  private baseOptions: ApiFetchOptions<any>
  public api: ReturnType<typeof useBaseApi>

  public constructor(baseOptions: ApiFetchOptions<any>) {
    this.baseOptions = baseOptions
    this.api = useBaseApi(this.baseOptions)
  }
}
