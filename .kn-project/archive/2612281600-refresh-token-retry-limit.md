# 2612281600 - refresh-token-retry-limit

- Created: 2026-12-28 / Archived: 2026-12-28 15:31
- Issue: KNightING/camelot-nuxt-layer#106
- Milestone: 4.7.1.4 / Base Branch: 4.7.1.4

## Summary
修正 `useFetch` 系列在 API 持續回 401 時無限重送，`maxRefreshRetry` 恢復作用。
同時修正 `useLFetch` 刷新後沒有重送，以及刷新失敗時 handler 被呼叫兩次。

## Cross-Repo Scope
無（單一 repo）

## Key Decisions
- **[意圖]** 上限由使用 layer 的開發者以 `maxRefreshRetry` 設定；加入此機制的 commit 即如此設計，無限重送是缺陷。
- **[修法]** 刷新與重送移到 `useFetch` 的 `$fetch` 外層，次數在單次請求內計算，不再依賴 `result.refresh()`。
- **[資安]** 傳入自訂 `$fetch` 後 Nuxt 不再自行判斷，故沿用 Nuxt 的條件：SSR 只有站內路徑轉送 cookie。
- **[不納入]** `fetch()` 次數正確，行為不變；自動恢復的 401 仍會先觸發它的攔截器。

## Acceptance Results
- 重試上限：總請求數不超過 `1 + maxRefreshRetry`／數秒內近 50 次且不停止 → 上限 1 為 2 次、上限 2 為 3 次，通過
- 懶載入：刷新後重送並取得資料／停在 error → 通過
- 刷新失敗：handler 呼叫 1 次／2 次 → 1 次，通過
- SSR：401 刷新後重送；cookie 只送站內 API／未等待的請求沒有重送 → 會重送，外部 API 未收到 cookie，通過
- `fetch()`：事件順序不變 → 前後相同，通過
- 品質：lint、typecheck、build 通過；測試 83 項（原 74 項未改），通過

## Deviations
無

## Impact Files
- `app/composables/useBaseApi.ts` (`createRefreshingFetch`、`resolveBaseFetch`) — 新的重送邏輯
- `tests/composables/useBaseApi.test.ts` — 新增
- `tests/nuxt-stubs.ts`、`vitest.config.ts` — `useFetch` 替身

## Wiki Changes

| 頁面 | 日期 | 版本 | 變動 | Issue | PR |
|---|---|---|---|---|---|
| `features/composables/useBaseApi.md` | 2026-12-28 | 4.7.1.4 | 修正 useFetch 系列的重試上限與刷新後重送 | [#106](https://github.com/KNightING/camelot-nuxt-layer/issues/106) | [PR #107](https://github.com/KNightING/camelot-nuxt-layer/pull/107) |
