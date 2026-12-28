import { defineNuxtModule } from '@nuxt/kit'

/**
 * Nuxt 內建的 `csp` 只替渲染的頁面送標頭。
 * 這裡把同一份指令寫進 runtimeConfig，供 securityPlugin 補在 API、靜態檔與 worker 腳本的回應上。
 */
export default defineNuxtModule({
  setup(_options, nuxt) {
    // 等所有模組跑完再讀，才包含它們追加的來源
    nuxt.hook('modules:done', () => {
      const {
        csp, runtimeConfig,
      } = nuxt.options
      // reportOnly 代表消費端還在觀察，不可對非頁面回應強制執行
      if (!csp || csp.reportOnly) return

      runtimeConfig.securityPlugin.nonPageCsp = Object.entries(csp.directives)
        .filter(([, sources]) => sources !== false)
        .map(([name, sources]) => {
          if (!Array.isArray(sources)) return name
          // 空清單的來源指令等同全部禁止，與 Nuxt 編譯頁面 CSP 的規則一致
          const allowList = sources.length || !name.includes('-src') ? sources : ['\'none\'']
          return [name, ...new Set(allowList)].join(' ')
        })
        .join('; ')
    })
  },
})
