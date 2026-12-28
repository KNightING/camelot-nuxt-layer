import { definePlugin } from 'nitro'
import type { H3Event } from 'nitro/h3'
import { useRuntimeConfig } from 'nuxt/server'

// 這兩個值在 Permissions-Policy 是關鍵字，不加引號；其餘來源都是網址，須加雙引號
const PERMISSIONS_POLICY_KEYWORDS: readonly string[] = ['self', '*']

/** 送出 CSP 以外的安全標頭；頁面的 CSP 由 Nuxt 內建的 `csp` 負責 */
export default definePlugin((nitroApp) => {
  const { securityPlugin } = useRuntimeConfig()

  if (!securityPlugin.enabled) {
    return
  }

  if (import.meta.prerender) {
    return
  }

  nitroApp.hooks.hook('request', (event) => {
    // 處理函式直接回傳 fetch() 或 Response.redirect() 時，標頭是唯讀的，response hook 無法改寫；
    // 先登記一個標頭，h3 就會改建可寫的回應。錯誤狀態碼讀的是另一份標頭，兩份都要登記
    // hook 型別只宣告最小的 HTTPEvent，Nitro 實際傳入的是 h3 的 H3Event
    const { res } = event as H3Event
    for (const headers of [res.headers, res.errHeaders]) {
      headers.set('X-Content-Type-Options', 'nosniff')
    }
  })

  nitroApp.hooks.hook('response', (response) => {
    const { headers } = response
    const isPage = headers.get('content-type') === 'text/html;charset=utf-8'
    const isError = response.status >= 400
    const {
      crossOriginOpenerPolicy, crossOriginResourcePolicy, nonPageCsp, permissionsPolicy,
    } = securityPlugin

    const securityHeaders = {
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      // 錯誤可能是暫時的，快取會讓瀏覽器在恢復後仍看到錯誤
      'Cache-Control': isPage || isError ? 'no-store' : 'max-age=600',
      // Nuxt 只替渲染的頁面送 CSP；API、靜態檔與 worker 腳本由此補上，已有的不覆蓋
      'Content-Security-Policy': headers.get('Content-Security-Policy') ?? nonPageCsp,
      'Permissions-Policy': getPermissionsPolicyString(permissionsPolicy),
      'Cross-Origin-Opener-Policy': crossOriginOpenerPolicy,
      'Cross-Origin-Resource-Policy': crossOriginResourcePolicy,
      'X-Frame-Options': isError ? 'DENY' : '',
    }

    for (const [key, value] of Object.entries(securityHeaders)) {
      // 消費端以空字串停用該標頭
      if (!value) continue
      headers.set(key, value)
    }

    // Nuxt 渲染時會自動加上，移除以免洩漏使用的框架
    headers.delete('X-Powered-By')
  })
})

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
