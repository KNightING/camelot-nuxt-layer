import { afterEach, describe, expect, it, vi } from 'vitest'

type Hook = (event: unknown) => void

const createConfig = () => ({
  enabled: true,
  useNonce: true,
  contentSecurityPolicy: {
    connect: [] as string[],
    font: [] as string[],
    frame: [] as string[],
    img: [] as string[],
    manifest: [] as string[],
    media: [] as string[],
    object: [] as string[],
    script: [] as string[],
    style: [] as string[],
    worker: [] as string[],
    frameAncestors: [] as string[],
    formAction: [] as string[],
    baseUri: [] as string[],
  },
  permissionsPolicy: {
    camera: [],
    microphone: [],
    geolocation: [],
  } as Record<string, string[]>,
  crossOriginOpenerPolicy: 'same-origin-allow-popups',
  crossOriginResourcePolicy: 'same-origin',
})

type SecurityConfig = ReturnType<typeof createConfig>

/** 以替身執行插件的 beforeResponse，回傳最後送出的標頭（鍵為小寫） */
const respond = async (customize: (config: SecurityConfig) => void = () => {}) => {
  const config = createConfig()
  customize(config)
  const hooks = new Map<string, Hook>()
  const headers = new Map<string, string>([['x-powered-by', 'Nuxt']])

  vi.stubGlobal('defineNitroPlugin', (plugin: unknown) => plugin)
  vi.stubGlobal('useRuntimeConfig', () => ({ securityPlugin: config }))
  vi.resetModules()

  const { default: plugin } = await import('../../server/plugins/securityPlugin')
  const nitroApp = { hooks: { hook: (name: string, handler: Hook) => hooks.set(name, handler) } }
  await Reflect.apply(plugin, undefined, [nitroApp])

  hooks.get('beforeResponse')?.({
    context: { security: { nonce: 'test-nonce' } },
    node: {
      res: {
        getHeader: (name: string) => headers.get(name.toLowerCase()),
        setHeader: (name: string, value: string) => headers.set(name.toLowerCase(), value),
        removeHeader: (name: string) => headers.delete(name.toLowerCase()),
      },
    },
  })
  return headers
}

/** 取出 CSP 中某個指令的來源清單 */
const directive = (headers: Map<string, string>, name: string) => {
  const entries = (headers.get('content-security-policy') ?? '')
    .split(';')
    .map(entry => entry.trim().split(/\s+/))
  return entries.find(([key]) => key === name)?.slice(1)
}

describe('securityPlugin', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('預設送出所有安全標頭，並移除 X-Powered-By', async () => {
    const headers = await respond()
    expect(headers.get('permissions-policy')).toBe('camera=(), microphone=(), geolocation=()')
    expect(headers.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups')
    expect(headers.get('cross-origin-resource-policy')).toBe('same-origin')
    expect(directive(headers, 'form-action')).toEqual(['\'self\''])
    expect(directive(headers, 'base-uri')).toEqual(['\'self\''])
    expect(headers.has('x-powered-by')).toBe(false)
  })

  it('formAction 與 baseUri 追加來源，保留 self', async () => {
    const headers = await respond((config) => {
      config.contentSecurityPolicy.formAction = ['https://pay.example.com']
      config.contentSecurityPolicy.baseUri = ['https://cdn.example.com']
    })
    expect(directive(headers, 'form-action')).toEqual(['\'self\'', 'https://pay.example.com'])
    expect(directive(headers, 'base-uri')).toEqual(['\'self\'', 'https://cdn.example.com'])
  })

  it('permissionsPolicy 的關鍵字不加引號、網址加雙引號，也接受 CSP 的 self 寫法', async () => {
    const headers = await respond((config) => {
      config.permissionsPolicy = {
        camera: ['self', 'https://scan.example.com'],
        microphone: ['\'self\''],
        geolocation: ['*'],
        payment: [],
      }
    })
    expect(headers.get('permissions-policy')).toBe(
      'camera=(self "https://scan.example.com"), microphone=(self), geolocation=(*), payment=()',
    )
  })

  it('空字串或空物件停用對應的標頭', async () => {
    const headers = await respond((config) => {
      config.permissionsPolicy = {}
      config.crossOriginOpenerPolicy = ''
      config.crossOriginResourcePolicy = ''
    })
    expect(headers.has('permissions-policy')).toBe(false)
    expect(headers.has('cross-origin-opener-policy')).toBe(false)
    expect(headers.has('cross-origin-resource-policy')).toBe(false)
  })

  it.each([true, false])('wasm-unsafe-eval 放在 script-src 而非 worker-src（useNonce: %s）', async (useNonce) => {
    const headers = await respond((config) => {
      config.useNonce = useNonce
    })
    expect(directive(headers, 'script-src')).toContain('\'wasm-unsafe-eval\'')
    expect(directive(headers, 'script-src')).not.toContain('\'unsafe-eval\'')
    expect(directive(headers, 'worker-src')).not.toContain('\'wasm-unsafe-eval\'')
  })
})
