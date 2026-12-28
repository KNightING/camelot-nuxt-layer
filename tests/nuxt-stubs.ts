import { ref } from 'vue'
import type { Ref } from 'vue'

const states = new Map<string, Ref<unknown>>()

/** Nuxt `useState` 的測試替身：同 key 共用同一個 ref */
export const useState = <T>(key: string, init?: () => T): Ref<T> => {
  if (!states.has(key)) states.set(key, ref(init?.()) as Ref<unknown>)
  return states.get(key) as Ref<T>
}

/** 清空所有 `useState`，供測試之間隔離 */
export const resetStates = () => states.clear()

/** Nuxt `useAsyncData` 的測試替身：立即執行 handler，回傳可 await 的 { data, error } */
export const useAsyncData = <T>(_key: string, handler: () => Promise<T>) => {
  const data = ref<T | null>(null)
  const error = ref<unknown>(null)
  const promise = handler()
    .then((value) => { data.value = value })
    .catch((e) => { error.value = e })
    .then(() => ({
      data,
      error,
    }))
  return Object.assign(promise, {
    data,
    error,
  })
}

type CookieCodec = {
  decode: (raw: string) => unknown
  encode: (value: unknown) => string
}

/** 瀏覽器 cookie 的替身，存放編碼後的原始字串 */
export const cookieJar = new Map<string, string>()

/** Nuxt `createUseCookie` 的測試替身：單次呼叫的選項優先於預設；空值刪除 cookie，不經過編碼 */
export const createUseCookie = (defaults: CookieCodec) => (key: string, options?: Partial<CookieCodec>) => {
  const {
    decode, encode,
  } = {
    ...defaults,
    ...options,
  }
  return {
    get value() {
      const raw = cookieJar.get(key)
      return raw === undefined ? undefined : decode(raw)
    },
    set value(value) {
      if (value === undefined || value === null) cookieJar.delete(key)
      else cookieJar.set(key, encode(value))
    },
  }
}

type FetchLike = (request: string, options: Record<string, unknown>) => Promise<unknown>
type FetchAddon = {
  setup: (options: Record<string, unknown>) => ((asyncData: { status: Ref<string> }) => object) | undefined
}

export const defineUseFetchAddon = <T>(addon: T) => addon

/**
 * Nuxt `createUseFetch` 的測試替身：套用 addon 後立即送出請求，回傳可 await 的結果
 *
 * 只重現 addon 的合約（攔截器先整理成陣列、選項是複本），key、快取與 SSR 由實際 Nuxt 驗證
 */
export const createUseFetch = ({ addons }: { addons: FetchAddon[] }) => (url: string, callerOptions: Record<string, unknown>) => {
  const options: Record<string, unknown> = { ...callerOptions }
  for (const key of ['onRequest', 'onRequestError', 'onResponse', 'onResponseError']) options[key] = []
  const extensions = addons.map(addon => addon.setup(options))

  const data = ref<unknown>()
  const error = ref<unknown>()
  const status = ref('idle')
  const refresh = async () => {
    status.value = 'pending'
    const transform = (options.transform ?? ((value: unknown) => value)) as (value: unknown) => unknown
    try {
      data.value = transform(await (options.$fetch as FetchLike)(url, options))
      status.value = 'success'
    }
    catch (e) {
      error.value = e
      status.value = 'error'
    }
  }

  const result = {
    data,
    error,
    status,
    refresh,
  }
  return Object.assign(result, ...extensions.map(extend => extend?.({ status })))
}
