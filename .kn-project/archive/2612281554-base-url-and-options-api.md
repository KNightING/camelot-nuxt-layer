# 2612281554 - base-url-and-options-api

- Created: 2026-12-28 / Archived: 2026-12-28
- Issue: KNightING/camelot-nuxt-layer#104
- Milestone: 5.0.0.0 / Base Branch: 5.0.0.0

## Summary
修正 Nuxt 5 升級後的兩個設定問題：消費端的 `NUXT_APP_BASE_URL` 失效，以及拖曳編輯器圖片時沒有預覽圖。

## Cross-Repo Scope
無（單一 repo）

## Key Decisions
- **[baseURL]** 移除 layer 的 `app.baseURL: '/'`；預設值相同，但寫在設定檔會讓環境變數被忽略。
- **[Options API]** 開啟 `vue.optionsApi`，因為 tiptap 的 NodeViewWrapper 需要它。
- **[完成後]** commit + push，不開 PR，等 Nuxt 5 正式版。

## Acceptance Results
- 子路徑：以 `/prefix/` 建置，`/prefix/` 由 404 變 200，通過
- 圖片拖曳：開始拖曳時由沒有預覽圖、不選取，變成兩者都有；實際拖拉可搬到第一段，通過
- 成本：瀏覽器端 JS 壓縮後 258,689 → 261,354 bytes

## Deviations
- 原先判斷圖片「無法拖曳」是錯的：關閉 Options API 時搬移仍正常，只少了預覽圖與自動選取。

## Impact Files
- `nuxt.config.ts` — 移除 `app.baseURL`、新增 `vue.optionsApi`
- `tests/nuxtConfig.test.ts` — 新增
- `README.md` — 新增子路徑部署說明

## Wiki Changes

| 頁面 | 日期 | 版本 | 變動 | Issue | PR |
|---|---|---|---|---|---|
| `environment.md` | 2026-12-28 | 5.0.0.0 | 修正子路徑環境變數失效與圖片拖曳預覽 | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | — |
| `features/components/Internal-editor-ResizableImageView.md` | 2026-12-28 | 5.0.0.0 | 修正子路徑環境變數失效與圖片拖曳預覽 | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | — |
