import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiFetchOptions } from '../../app/composables/useBaseApi'
import { ContentType, useBaseApi } from '../../app/composables/useBaseApi'

type Item = { at: Date }

const VALID_TOKEN = 'new'
const network = vi.fn<typeof fetch>()

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json' },
})

/** 建立 API 與事件紀錄；refresh 成功時換成有效 token */
const setup = (options: Partial<ApiFetchOptions> = {}, refreshed = true) => {
  const events: string[] = []
  let token = 'old'
  const refreshTokenHandler = vi.fn(async () => {
    events.push('refresh')
    if (refreshed) token = VALID_TOKEN
    return refreshed
  })
  const api = useBaseApi({
    baseURL: 'http://api.test',
    autoRefreshToken: true,
    refreshTokenHandler,
    onRequests: [({ options: request }) => request.headers.set('Authorization', token)],
    onResponses: [({ response }) => { events.push(`response ${response.status}`) }],
    onResponseErrors: [({ response }) => { events.push(`error ${response.status}`) }],
    ...options,
  })
  return {
    api,
    events,
    refreshTokenHandler,
  }
}

/** 兩種取用方式應有相同的刷新行為，統一成「資料或錯誤狀態碼」比較 */
const consumers = {
  useBFetch: async (api: ReturnType<typeof useBaseApi>, path = '/items') => {
    const {
      data, error, refresh,
    } = api.get<unknown>(path).useBFetch()
    await refresh()
    const status = (error.value as { status?: number } | undefined)?.status
    return status ?? data.value
  },
  fetch: async (api: ReturnType<typeof useBaseApi>, path = '/items') =>
    api.get<unknown>(path).fetch().catch((error: { status?: number }) => error.status),
}

const sentHeaders = (call = 0) => new Headers(network.mock.calls[call]?.[1]?.headers)

beforeEach(() => {
  vi.stubGlobal('fetch', network)
  network.mockImplementation(async (_url, init) =>
    new Headers(init?.headers).get('Authorization') === VALID_TOKEN
      ? json(200, { ok: true })
      : json(401, { code: 'EXPIRED' }))
})

afterEach(() => {
  network.mockReset()
  vi.unstubAllGlobals()
})

describe.each(Object.entries(consumers))('%s 的 refresh token', (_name, consume) => {
  it('刷新成功後重送，被放棄的 401 不觸發攔截器', async () => {
    const {
      api, events,
    } = setup()
    expect(await consume(api)).toEqual({ ok: true })
    expect(events).toEqual(['refresh', 'response 200'])
    expect(network).toHaveBeenCalledTimes(2)
  })

  it('ignoreResponseError 時同樣重送', async () => {
    const {
      api, events,
    } = setup({ ignoreResponseError: true })
    expect(await consume(api)).toEqual({ ok: true })
    expect(events).toEqual(['refresh', 'response 200'])
  })

  it('刷新失敗時只刷新一次並交出錯誤', async () => {
    const {
      api, events,
    } = setup({}, false)
    expect(await consume(api)).toBe(401)
    expect(events).toEqual(['refresh', 'response 401', 'error 401'])
    expect(network).toHaveBeenCalledTimes(1)
  })

  it.each([0, 1, 3])('持續 401 時最多重送 maxRefreshRetry（%i）次', async (maxRefreshRetry) => {
    network.mockImplementation(async () => json(401, {}))
    const {
      api, events, refreshTokenHandler,
    } = setup({ maxRefreshRetry })
    expect(await consume(api)).toBe(401)
    expect(network).toHaveBeenCalledTimes(maxRefreshRetry + 1)
    expect(refreshTokenHandler).toHaveBeenCalledTimes(maxRefreshRetry)
    expect(events.slice(maxRefreshRetry)).toEqual(['response 401', 'error 401'])
  })

  it('同時多個 401 只刷新一次', async () => {
    const {
      api, refreshTokenHandler,
    } = setup()
    await Promise.all([consume(api, '/a'), consume(api, '/b'), consume(api, '/c')])
    expect(refreshTokenHandler).toHaveBeenCalledTimes(1)
  })

  it('未開啟 autoRefreshToken 時不刷新', async () => {
    const {
      api, refreshTokenHandler,
    } = setup({ autoRefreshToken: false })
    expect(await consume(api)).toBe(401)
    expect(refreshTokenHandler).not.toHaveBeenCalled()
  })

  it('依 shouldRefreshToken 判斷', async () => {
    const {
      api, refreshTokenHandler,
    } = setup({ shouldRefreshToken: response => response._data?.code === 'OTHER' })
    expect(await consume(api)).toBe(401)
    expect(refreshTokenHandler).not.toHaveBeenCalled()
  })
})

it('useFetch 系列沿用自訂的 $fetch', async () => {
  const customFetch = vi.fn(async () => ({ custom: true }))
  // 測試替身只實作呼叫簽章，不含 raw、create 等成員
  const { api } = setup({ $fetch: customFetch as unknown as ApiFetchOptions['$fetch'] })
  expect(await consumers.useBFetch(api)).toEqual({ custom: true })
  expect(network).not.toHaveBeenCalled()
})

describe('請求標頭', () => {
  it('預設加上 JSON 與安全標頭', async () => {
    const { api } = setup()
    await consumers.fetch(api)
    expect(sentHeaders().get('Content-Type')).toBe('application/json')
    expect(sentHeaders().get('X-Content-Type-Options')).toBe('nosniff')
    expect(sentHeaders().get('Referrer-Policy')).toBe('same-origin')
  })

  it('可關閉安全標頭；multipart 不指定 Content-Type', async () => {
    const { api } = setup({
      addSecureHeaderRequest: false,
      contentType: ContentType.MultiPartFormData,
    })
    await consumers.useBFetch(api)
    expect(sentHeaders().has('Content-Type')).toBe(false)
    expect(sentHeaders().has('X-Content-Type-Options')).toBe(false)
  })
})

describe('日期還原', () => {
  it.each([
    ['物件', { at: '2026-01-01' }],
    ['陣列', [{ at: '2026-01-01' }]],
  ])('%s的指定欄位轉成 Date', async (_name, body) => {
    network.mockImplementation(async () => json(200, body))
    const { api } = setup({ transDateKeys: ['at'] })
    const viaFetch = await api.get<Item | Item[]>('/items').fetch()
    const viaUse = await consumers.useBFetch(api) as Item | Item[]
    for (const result of [viaFetch, viaUse]) {
      expect([result].flat()[0]?.at).toEqual(new Date('2026-01-01'))
    }
  })
})

describe('fetch 的中止', () => {
  it('刷新期間中止後不會以失效的訊號重送成功', async () => {
    const controller = new AbortController()
    const { api } = setup({
      refreshTokenHandler: async () => {
        controller.abort()
        return true
      },
    })
    network.mockImplementation(async (_url, init) => {
      init?.signal?.throwIfAborted()
      return json(401, {})
    })
    await expect(api.get('/items').fetch({}, 0, controller.signal)).rejects.toThrow(/abort/i)
    expect(network).toHaveBeenCalledTimes(2)
  })
})
