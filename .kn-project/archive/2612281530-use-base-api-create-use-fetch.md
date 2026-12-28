# 2612281530 - use-base-api-create-use-fetch

- Created: 2026-12-28 / Archived: 2026-12-28 15:08
- Issue: KNightING/camelot-nuxt-layer#104
- Milestone: 5.0.0.0 / Base Branch: 5.0.0.0

## Summary
`useBaseApi` 改以 Nuxt 的 `createUseFetch` 與 addon 建立，useFetch 系列與 `fetch()` 共用同一份攔截器與 refresh token 邏輯。
一併修正：持續 401 時無限重送、懶載入與 SSR 刷新後沒有重送、SSR 頁面在瀏覽器多抓一次。

## Cross-Repo Scope
無（單一 repo）

## Key Decisions
- **[範圍]** 沿用分支與 issue #104，建立在尚未合併的 Nuxt 5 升級上。
- **[攔截器]** 自動恢復的 401 不觸發任何攔截器，兩種取用方式一致（使用者決定）；`fetch()` 以前會觸發。
- **[刷新位置]** 判斷放在第一個 `onResponse`，刷新成功就中斷該次回應並重送。原本以 `result.refresh()` 重送，會被 `dedupe: 'defer'` 忽略，SSR 也不會等它。
- **[重試計數]** 改為單次請求內計數。原本的計數在最後一次 401 被 `onResponse` 歸零，等於沒有上限。
- **[hydration]** `cachePolicy: 'none'` 不再自訂 getCachedData，沿用 Nuxt 預設。
- **[匯出]** 新增 `useApiBaseFetch`：必須具名匯出，Nuxt 才會注入 key。
- **[完成後]** commit + push，不開 PR，等 Nuxt 5 正式版。

## Acceptance Results
- G1 共用：攔截器與 refresh 判斷各一份／原本各兩份 → 各一份；lint、typecheck、build 通過，測試 115 項（原 92 項未改），通過
- G2 缺陷：同一份探測頁前後比對 → 全部修正；請求數等於 `1 + maxRefreshRetry`；同時三個 401 只刷新一次，通過
- G3 相容：匯出不減少 → 新增 1 個、減少 0 個；`useTestApi` 未改即通過型別檢查，通過

## Deviations
- useFetch 系列的 `coverOptions` 現在可覆寫攔截器、內容型別等自訂選項；以前型別允許但沒有作用。
- 選項裡的 `getCachedData` 現在會生效；以前一律被忽略。

## Impact Files
- `app/composables/useBaseApi.ts` (`withTokenRefresh`、`createRequestHooks`、`apiAddon`、`useApiBaseFetch`) — 主要改寫
- `tests/composables/useBaseApi.test.ts` — 新增
- `tests/nuxt-stubs.ts`、`vitest.config.ts` — `createUseFetch`、`defineUseFetchAddon` 替身

## Wiki Changes

| 頁面 | 日期 | 版本 | 變動 | Issue | PR |
|---|---|---|---|---|---|
| `features/composables/useBaseApi.md` | 2026-12-28 | 5.0.0.0 | 改用 createUseFetch 並修正 refresh token 重送 | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | — |
| `platform/api-client.md` | 2026-12-28 | 5.0.0.0 | 改用 createUseFetch 並修正 refresh token 重送 | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | — |
