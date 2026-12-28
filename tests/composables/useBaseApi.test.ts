import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiFetchOptions } from '../../app/composables/useBaseApi'
import { useBaseApi } from '../../app/composables/useBaseApi'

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

const load = async (api: ReturnType<typeof useBaseApi>, path = '/items') => {
  const {
    data, error, refresh,
  } = api.get<unknown>(path).useBFetch()
  await refresh()
  return (error.value as { status?: number } | undefined)?.status ?? data.value
}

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

describe('useFetch 系列的 refresh token', () => {
  it.each([false, true])('刷新成功後重送，被放棄的 401 不觸發攔截器（ignoreResponseError: %s）', async (ignoreResponseError) => {
    const {
      api, events,
    } = setup({ ignoreResponseError })
    expect(await load(api)).toEqual({ ok: true })
    expect(events).toEqual(['refresh', 'response 200'])
    expect(network).toHaveBeenCalledTimes(2)
  })

  it('刷新失敗時只刷新一次並交出錯誤', async () => {
    const {
      api, events,
    } = setup({}, false)
    expect(await load(api)).toBe(401)
    expect(events).toEqual(['refresh', 'response 401', 'error 401'])
    expect(network).toHaveBeenCalledTimes(1)
  })

  it.each([0, 1, 3])('持續 401 時最多重送 maxRefreshRetry（%i）次', async (maxRefreshRetry) => {
    network.mockImplementation(async () => json(401, {}))
    const {
      api, refreshTokenHandler,
    } = setup({ maxRefreshRetry })
    expect(await load(api)).toBe(401)
    expect(network).toHaveBeenCalledTimes(maxRefreshRetry + 1)
    expect(refreshTokenHandler).toHaveBeenCalledTimes(maxRefreshRetry)
  })

  it('同時多個 401 只刷新一次', async () => {
    const {
      api, refreshTokenHandler,
    } = setup()
    await Promise.all(['/a', '/b', '/c'].map(path => load(api, path)))
    expect(refreshTokenHandler).toHaveBeenCalledTimes(1)
  })

  it('沿用自訂的 $fetch', async () => {
    const customFetch = vi.fn(async () => ({ custom: true }))
    // 測試替身只實作呼叫簽章，不含 raw、create 等成員
    const { api } = setup({ $fetch: customFetch as unknown as ApiFetchOptions['$fetch'] })
    expect(await load(api)).toEqual({ custom: true })
    expect(network).not.toHaveBeenCalled()
  })
})

it('fetch() 維持原行為：401 觸發攔截器後刷新並重送', async () => {
  const {
    api, events,
  } = setup()
  expect(await api.get('/items').fetch()).toEqual({ ok: true })
  expect(events).toEqual(['response 401', 'error 401', 'refresh', 'response 200'])
})
