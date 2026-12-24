import { randomBytes } from 'node:crypto'

const LINK_RE = /<link([^>]*?>)/gi
const SCRIPT_RE = /<script([^>]*?>)/gi
const STYLE_RE = /<style([^>]*?>)/gi

// 這兩個值在 Permissions-Policy 是關鍵字，不加引號；其餘來源都是網址，須加雙引號
const PERMISSIONS_POLICY_KEYWORDS: readonly string[] = ['self', '*']

export default defineNitroPlugin((nitroApp) => {
  const runtimeConfig = useRuntimeConfig()

  if (!runtimeConfig.securityPlugin.enabled) {
    return
  }

  if (import.meta.prerender) {
    return
  }

  nitroApp.hooks.hook('request', async (event) => {
    if (!runtimeConfig.securityPlugin.useNonce) return
    if (event.context.security?.nonce) {
      // When rendering server-only (NuxtIsland) components, each component will trigger a request event.
      // The request context is shared between the event that renders the actual page and the island request events.
      // Make sure to only generate the nonce once.
      return
    }
    event.context.security = {
      nonce: randomBytes(16).toString('base64'),
    }
  })

  // Set the nonce attribute on all script, style, and link tags.
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    if (!runtimeConfig.securityPlugin.useNonce) return
    const nonce = event.context.security!.nonce!
    // Scan all relevant sections of the NuxtRenderHtmlContext
    type Section = 'body' | 'bodyAppend' | 'bodyPrepend' | 'head'
    const sections = ['body', 'bodyAppend', 'bodyPrepend', 'head'] as Section[]
    for (const section of sections) {
      html[section] = html[section].map((element) => {
        // Add nonce to all link tags
        element = element.replace(LINK_RE, (match, rest) => {
          return `<link nonce="${nonce}" ${rest}`
        })
        // Add nonce to all script tags
        element = element.replace(SCRIPT_RE, (match, rest) => {
          return `<script nonce="${nonce}" ${rest}`
        })
        // Add nonce to all style tags
        element = element.replace(STYLE_RE, (match, rest) => {
          return `<style nonce="${nonce}" ${rest}`
        })
        return element
      })
    }

    // Add meta header for Vite in development
    if (import.meta.dev) {
      html.head.push(
        `<meta property="csp-nonce" nonce="${nonce}">`,
      )
    }
  })

  nitroApp.hooks.hook('beforeResponse', (event) => {
    let nonce: string | undefined = undefined
    if (runtimeConfig.securityPlugin.useNonce) {
      nonce = event.context.security!.nonce!
    }

    let cacheControl = 'max-age=600'

    if (event.node.res.getHeader('content-type') === 'text/html;charset=utf-8') {
      cacheControl = 'no-store'
    }

    const {
      crossOriginOpenerPolicy, crossOriginResourcePolicy, permissionsPolicy,
    } = runtimeConfig.securityPlugin

    const header = {
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'Cache-Control': cacheControl,
      'Content-Security-Policy': getCspString(nonce),
      'Permissions-Policy': getPermissionsPolicyString(permissionsPolicy),
      'Cross-Origin-Opener-Policy': crossOriginOpenerPolicy,
      'Cross-Origin-Resource-Policy': crossOriginResourcePolicy,
    }

    // foreach header
    for (const [key, value] of Object.entries(header)) {
      // 消費端以空字串停用該標頭
      if (!value) continue
      event.node.res.setHeader(key, value)
    }

    // Nuxt 渲染時會自動加上，移除以免洩漏使用的框架
    event.node.res.removeHeader('X-Powered-By')
  })
})

const combineCsp = (origin: string[], add: string[]) => {
  const newCspArray: string[] = [
    ...origin,
  ]

  for (const source of add) {
    if (source) {
      newCspArray.push(source)
    }
  }
  return newCspArray
}

const getPermissionsPolicyString = (policy: Record<string, string[]>) => {
  return Object.entries(policy)
    .map(([feature, sources]) => {
      const allowList = sources
        .filter(Boolean)
        // 容許沿用 CSP 的 'self' 寫法
        .map(source => source.replaceAll('\'', ''))
        .map(source => PERMISSIONS_POLICY_KEYWORDS.includes(source) ? source : `"${source}"`)
      return `${feature}=(${allowList.join(' ')})`
    })
    .join(', ')
}

const getCspString = (nonce: string | undefined) => {
  let result = ''
  result += 'default-src \'self\';'

  const config = useRuntimeConfig()

  const font = combineCsp([
    'data:',
    'https://fonts.gstatic.com/',
    'http://fonts.gstatic.com/',
  ], config.securityPlugin.contentSecurityPolicy.font)
  result += `font-src 'self' ${font.join(' ')}; `

  const frame = combineCsp([
    '\'unsafe-inline\'',
  ], config.securityPlugin.contentSecurityPolicy.frame)
  result += `frame-src 'self' ${frame.join(' ')}; `

  const frameAncestors = combineCsp([], config.securityPlugin.contentSecurityPolicy.frameAncestors)
  result += `frame-ancestors 'self' ${frameAncestors.join(' ')}; `

  const media = combineCsp([], config.securityPlugin.contentSecurityPolicy.media)
  result += `media-src 'self' ${media.join(' ')}; `

  const object = combineCsp([], config.securityPlugin.contentSecurityPolicy.object)
  result += `object-src 'self' ${object.join(' ')}; `

  const manifest = combineCsp([], config.securityPlugin.contentSecurityPolicy.manifest)
  result += `manifest-src 'self' ${manifest.join(' ')}; `

  const worker = combineCsp(['\'unsafe-inline\'', 'blob:'], config.securityPlugin.contentSecurityPolicy.worker)
  result += `worker-src 'self' ${worker.join(' ')}; `

  // wasm-unsafe-eval 只在 script-src 有效，頁面與 worker 都由此放行；只允許編譯 WASM，不放行 JavaScript 的 eval
  const script = combineCsp(['\'unsafe-inline\'', '\'wasm-unsafe-eval\''], config.securityPlugin.contentSecurityPolicy.script)

  if (nonce) {
    result += `script-src 'self' ${script.join(' ')} 'nonce-${nonce}' 'strict-dynamic'; `
  }
  else {
    result += `script-src 'self' ${script.join(' ')}; `
  }

  const style = combineCsp([
    'https://fonts.googleapis.com',
    '\'unsafe-inline\'',
  ], config.securityPlugin.contentSecurityPolicy.style)
  result += `style-src 'self' ${style.join(' ')}; `

  const img = combineCsp([
    'data:',
  ], config.securityPlugin.contentSecurityPolicy.img)
  result += `img-src 'self' ${img.join(' ')}; `

  const connect = combineCsp([], config.securityPlugin.contentSecurityPolicy.connect)
  result += `connect-src 'self' ${connect.join(' ')}; `

  // form-action 與 base-uri 不會回落到 default-src，須明確設定
  const formAction = combineCsp([], config.securityPlugin.contentSecurityPolicy.formAction)
  result += `form-action 'self' ${formAction.join(' ')}; `

  const baseUri = combineCsp([], config.securityPlugin.contentSecurityPolicy.baseUri)
  result += `base-uri 'self' ${baseUri.join(' ')}; `
  return result
}
