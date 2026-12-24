# 2612242259 - cupertino-popup-frosted-panel

- Created: 2026-12-24 22:59 / Archived: 2026-12-24 23:05
- Issue: KNightING/camelot-nuxt-layer#98
- Milestone: 4.7.1.2 / Base Branch: 4.7.1.2

## Summary
Cupertino 主題的 Select 選項面板與日期／時間選擇器面板改為毛玻璃：70% 底色加 24px 背景模糊，與 CascadeMenu 一致。
原本 Select 寫了模糊但底色不透明，看不出效果；選擇器面板則沒有模糊。

## Cross-Repo Scope
無（單一 repo）

## Key Decisions
- **[Milestone]** 4.7.1.2，與安全標頭同版。
- **[範圍]** 只改 Cupertino；Aqua 已有模糊，Material、Tactile、Sci-Fi 維持原樣。
- **[Q1]** 時間選擇器與頁內日曆共用 `panelClass`，一起改，外觀才一致。
- **[執行中]** Select 的模糊留在模板，不併入 `optionsSurfaceClass`；併入會讓傳入 `optionsContainerClass` 的專案失去現有模糊。
- **[完成後]** commit + 開 PR。

## Acceptance Results
- G1 Select 面板：透明度 0.7、`blur(24px)`、文字可讀／原為不透明、`blur(12px)` → 17 個面板皆符合，深淺色實測條紋背景模糊可見，通過
- G2 日期面板：同上且四角無方形裁切／原為不透明、無模糊 → 14 個選擇器浮層與 1 個頁內日曆的數值皆符合；DateV2 深淺色、DateRangeV2 深色實測，通過（數值於深色量測；DateRangeV2 淺色與時間選擇器未截圖）
- G3 其他不變：lint 0 錯、typecheck 0 錯、測試 71 項過 → 全部相同，其他四個主題的底色、模糊、圓角與改動前一致，通過

## Deviations
無

## Impact Files
- `app/components/Camelot/SelectV2.vue:171`、`:446` (`optionsSurfaceClass`) — Cupertino 面板半透明底色，模糊加強
- `app/composables/useCamelotPickerTheme.ts:50` (`panelClass`) — Cupertino 面板半透明加模糊
- `.kn-project/wiki/features/composables/useCamelotPickerTheme.md`、`.kn-project/wiki/features/components/SelectV2.md` — 面板說明

## Wiki Changes

| 頁面 | 日期 | 版本 | 變動 | Issue | PR |
|---|---|---|---|---|---|
| `features/components/SelectV2.md` | 2026-12-24 | 4.7.1.2 | Cupertino 選單與選擇器面板改為毛玻璃 | [#98](https://github.com/KNightING/camelot-nuxt-layer/issues/98) | [PR #99](https://github.com/KNightING/camelot-nuxt-layer/pull/99) |
| `features/composables/useCamelotPickerTheme.md` | 2026-12-24 | 4.7.1.2 | Cupertino 選單與選擇器面板改為毛玻璃 | [#98](https://github.com/KNightING/camelot-nuxt-layer/issues/98) | [PR #99](https://github.com/KNightING/camelot-nuxt-layer/pull/99) |
