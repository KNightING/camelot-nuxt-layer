import { describe, expect, it, vi } from 'vitest'

type Hook = (...args: unknown[]) => void

const runtime = vi.hoisted(() => ({ config: {} }))

vi.mock('nitro', () => ({ definePlugin: (plugin: unknown) => plugin }))
vi.mock('nuxt/server', () => ({ useRuntimeConfig: () => runtime.config }))

const createConfig = () => ({
  enabled: true,
  nonPageCsp: 'default-src \'self\'',
  permissionsPolicy: {
    camera: [],
    microphone: [],
    geolocation: [],
  } as Record<string, string[]>,
  crossOriginOpenerPolicy: 'same-origin-allow-popups',
  crossOriginResourcePolicy: 'same-origin',
})

type SecurityConfig = ReturnType<typeof createConfig>

type RespondOptions = {
  customize?: (config: SecurityConfig) => void
  headers?: Record<string, string>
  status?: number
}

/** 以替身執行插件的 response hook，回傳最後送出的標頭 */
const respond = async ({
  customize, headers = {}, status = 200,
}: RespondOptions = {}) => {
  const config = createConfig()
  customize?.(config)
  runtime.config = { securityPlugin: config }
  const hooks = new Map<string, Hook>()

  vi.resetModules()
  const { default: plugin } = await import('../../server/plugins/securityPlugin')
  const nitroApp = { hooks: { hook: (name: string, handler: Hook) => hooks.set(name, handler) } }
  await Reflect.apply(plugin, undefined, [nitroApp])

  const response = new Response(null, {
    status,
    headers: {
      'x-powered-by': 'Nuxt',
      ...headers,
    },
  })
  hooks.get('response')?.(response, {})
  return response.headers
}

describe('securityPlugin', () => {
  it('預設送出所有安全標頭，並移除 X-Powered-By', async () => {
    const headers = await respond()
    expect(headers.get('permissions-policy')).toBe('camera=(), microphone=(), geolocation=()')
    expect(headers.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups')
    expect(headers.get('cross-origin-resource-policy')).toBe('same-origin')
    expect(headers.has('x-powered-by')).toBe(false)
  })

  it('permissionsPolicy 的關鍵字不加引號、網址加雙引號，也接受 CSP 的 self 寫法', async () => {
    const headers = await respond({
      customize: (config) => {
        config.permissionsPolicy = {
          camera: ['self', 'https://scan.example.com'],
          microphone: ['\'self\''],
          geolocation: ['*'],
          payment: [],
        }
      },
    })
    expect(headers.get('permissions-policy')).toBe(
      'camera=(self "https://scan.example.com"), microphone=(self), geolocation=(*), payment=()',
    )
  })

  it('空字串或空物件停用對應的標頭', async () => {
    const headers = await respond({
      customize: (config) => {
        config.permissionsPolicy = {}
        config.crossOriginOpenerPolicy = ''
        config.crossOriginResourcePolicy = ''
      },
    })
    expect(headers.has('permissions-policy')).toBe(false)
    expect(headers.has('cross-origin-opener-policy')).toBe(false)
    expect(headers.has('cross-origin-resource-policy')).toBe(false)
  })

  it('頁面已有的 CSP 不覆蓋', async () => {
    const headers = await respond({ headers: { 'content-security-policy': 'default-src \'none\'' } })
    expect(headers.get('content-security-policy')).toBe('default-src \'none\'')
  })

  it('沒有 CSP 的回應補上 nonPageCsp，空字串則不送', async () => {
    const headers = await respond()
    expect(headers.get('content-security-policy')).toBe('default-src \'self\'')

    const disabled = await respond({
      customize: (config) => {
        config.nonPageCsp = ''
      },
    })
    expect(disabled.has('content-security-policy')).toBe(false)
  })

  it('頁面不快取，其他回應快取 10 分鐘', async () => {
    const page = await respond({ headers: { 'content-type': 'text/html;charset=utf-8' } })
    expect(page.get('cache-control')).toBe('no-store')

    const api = await respond({ headers: { 'content-type': 'application/json' } })
    expect(api.get('cache-control')).toBe('max-age=600')
  })

  it.each([404, 500])('錯誤回應（%i）不快取，也不可被內嵌', async (status) => {
    const headers = await respond({
      headers: { 'content-type': 'application/json' },
      status,
    })
    expect(headers.get('cache-control')).toBe('no-store')
    expect(headers.get('x-frame-options')).toBe('DENY')
  })
})
