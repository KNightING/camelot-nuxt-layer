# 2612281421 - upgrade-nuxt-5-0-0-alpha-1

- Created: 2026-12-28 14:21 / Archived: 2026-12-28 14:53
- Issue: KNightING/camelot-nuxt-layer#104
- Milestone: 5.0.0.0 / Base Branch: 5.0.0.0

## Summary
layer 升級到 Nuxt 5.0.0-alpha.1 與 Nitro v3，並以 Nuxt 內建功能取代自製的 CSP、nonce 與 cookie 轉換。
消費端的 CSP 設定改寫在 `csp.directives`，並需自行安裝 `nitro`、`vue`、`vue-router`、`giget`、`jiti`。
Nuxt 4 寫入的 cookie 仍可讀回；安全標頭的內容與升級前相同。

## Cross-Repo Scope
無（單一 repo）

## Key Decisions
- **[Milestone]** `5.0.0.0`，整個 alpha／beta／rc 期間共用，Nuxt 5 正式版前不併回 `main`。四段格式，不做版本檔同步。
- **[伺服器引擎]** Nitro v3 原生改寫，不開 `nitroLegacy`。
- **[CSP]** 改用內建 `csp`，移除 `contentSecurityPolicy` 與 `useNonce`。原因：`useCspNonce()` 只讀內建 `csp` 的 nonce；舊的正規式會替內文注入的 `<script>` 補 nonce 而放行。代價：建置時固定，環境變數不能在執行期切換。
- **[非頁面 CSP]** API、靜態檔與 worker 腳本送同一份 `csp.directives`，由 `modules/nonPageCsp.ts` 產生。原計畫的「固定嚴格 CSP」會套到 worker 腳本，擋掉它自己的連線與 WASM。
- **[錯誤回應]** 狀態碼 400 以上改為 `no-store` 並送 `X-Frame-Options: DENY`。Nitro v3 的錯誤回應也會經過插件，沿用 `max-age=600` 會讓瀏覽器快取暫時性的錯誤。
- **[drop-code]** `dropConsole` 只設在 `$client` 與 `$server`；設在共用的 `vite.build` 會被 Nitro 沿用，連伺服器錯誤都不再輸出。`server/` 自家的 console 以 `nitro.replace` 移除。
- **[cookie]** `useCookieProxy` 以 `createUseCookie` 提供 JSON 編解碼。看起來像 JSON 的字串改為加引號儲存，讀回仍是字串。
- **[fast-check]** 新增為開發依賴，以屬性測試驗證 cookie 寫入後讀回相同。
- **[版本釘死]** `nuxt`、`@nuxt/kit`、`nitro` 不用 `^`。
- **[另案]** `useBaseApi` 改用 `createUseFetch`，見 `2612281530-use-base-api-create-use-fetch`。

## Acceptance Results
- A1 指令：全部 exit 0，測試不少於基準／74 項 → install、lint、typecheck、test、build、generate 皆 0，測試 92 項，通過
- A2 遷移警告：本 repo 造成的 0 個／不適用 → 0 個；第三方 1 個，`NUXT_B8028`（`@nuxtjs/i18n`），通過
- A3 資安標頭：CSP 以外標頭相同、頁面 CSP 來源相同／升級前實測 → 8 個回應比對，頁面 CSP 與安全標頭相同；nonce 逐次不同且兩端同值；內文注入的 script 被瀏覽器擋下，通過。非安全標頭的差異見 Deviations
- A4 舊 cookie：物件、陣列、數字、布林、字串還原／不適用 → 單元測試與屬性測試通過，遠端消費端實測可讀，通過
- A5 畫面：無 error、無 hydration 警告／不適用 → 對話框、選單、日期、富文字編輯器、換頁正常，通過
- A6 遠端消費端：build 成功並渲染元件／不適用 → 依 README 清單安裝後通過

## Deviations
- 兩個 API 的 `Content-Type` 由 `text/html` 變為 `text/plain; charset=UTF-8`（Nitro v3 對字串的預設），內容不變。
- 404 頁不再送 `Vary: accept, sec-fetch-mode`；該頁為 `no-store`，不影響快取。
- 非頁面回應的 CSP 不含 nonce（升級前有，但沒有任何標籤使用它）。
- `unplugin-icons` 24.0.1 的 Nuxt 模組只在 Nuxt 3、4 加入圖示型別，改由 layer 的 `typescript.tsConfig` 宣告。
- `unplugin-vue-components` 32.1.0 的 peer 範圍不含 `@nuxt/kit` 5，安裝時有警告；本 repo 只用它的 Vite 外掛，不受影響。
- 三個 Dockerfile 未實際建置。
- README 的 `--drop-code` 範例少了 `=true`，照抄不會生效，已更正。

## Impact Files
- `package.json`、`pnpm-lock.yaml` — 依賴升級
- `nuxt.config.ts` (`csp`、`rolldownOptions`、`serverConsoleReplace`、`typescript.tsConfig`) — 移除舊 CSP 設定與 `nitro.esbuild`
- `modules/nonPageCsp.ts` — 新增
- `server/plugins/securityPlugin.ts` — 改為 Nitro v3 插件，移除 CSP 組字串與 nonce 注入
- `server/api/health/index.get.ts`、`server/api/version/index.get.ts` — 明確匯入
- `app/composables/useCookieProxy.ts` (`useJsonCookie`) — 相容 Nuxt 4 的編解碼
- `app/composables/useBaseApi.ts` — 選項型別改用 `nuxt/app` 的 `FetchOptions`
- `app/composables/useCurrentRoute.ts` — 標記 `@deprecated`
- `.playground/nuxt.config.ts` — `csp: false`
- `tests/composables/useCookieProxy.test.ts`（新增）、`tests/server/securityPlugin.test.ts`、`tests/nuxt-stubs.ts`、`vitest.config.ts`
- `README.md`、`Dockerfile.spa` — 必裝依賴、CSP 對照、drop-code

## Wiki Changes

| 頁面 | 日期 | 版本 | 變動 | Issue | PR |
|---|---|---|---|---|---|
| `dev/layer-integration.md` | 2026-12-28 | 5.0.0.0 | 升級到 Nuxt 5.0.0-alpha.1 與 Nitro v3，CSP 改用內建功能 | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | [PR #105](https://github.com/KNightING/camelot-nuxt-layer/pull/105) |
| `environment.md` | 2026-12-28 | 5.0.0.0 | 升級到 Nuxt 5.0.0-alpha.1 與 Nitro v3，CSP 改用內建功能 | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | [PR #105](https://github.com/KNightING/camelot-nuxt-layer/pull/105) |
| `features/composables/useCookieProxy.md` | 2026-12-28 | 5.0.0.0 | 升級到 Nuxt 5.0.0-alpha.1 與 Nitro v3，CSP 改用內建功能 | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | [PR #105](https://github.com/KNightING/camelot-nuxt-layer/pull/105) |
| `features/composables/useCurrentRoute.md` | 2026-12-28 | 5.0.0.0 | 升級到 Nuxt 5.0.0-alpha.1 與 Nitro v3，CSP 改用內建功能 | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | [PR #105](https://github.com/KNightING/camelot-nuxt-layer/pull/105) |
| `platform/architecture.md` | 2026-12-28 | 5.0.0.0 | 升級到 Nuxt 5.0.0-alpha.1 與 Nitro v3，CSP 改用內建功能 | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | [PR #105](https://github.com/KNightING/camelot-nuxt-layer/pull/105) |
