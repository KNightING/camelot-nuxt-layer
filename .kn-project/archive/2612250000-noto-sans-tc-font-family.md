# 2612250000-noto-sans-tc-font-family

- Created: 2026-12-25 00:00 / Archived: 2026-12-25 00:04
- Issue: KNightING/camelot-nuxt-layer#101
- Milestone: 4.7.1.3 / Base Branch: 4.7.1.3

## Summary
全站文字改為優先使用 layer 載入的 Noto Sans TC；先前載入後從未被套用，文字外觀依裝置而異。原因是字型模組載入 `Noto Sans TC`，全站規則卻寫 `Noto Sans CJK TC`，名稱對不上。原本的字型往後排當退回字型。升級後消費端的文字外觀會改變，並開始下載字型分片。

## Cross-Repo Scope
無（單一 repo）

## Key Decisions
- **[修改位置]** 改 layer 而非消費端 — 使用者選擇；載入與套用的名稱不一致，錯在 layer。
- **[字型來源]** 維持 Google Fonts — 使用者選擇；檔案可長期快取，不增加消費端伺服器負擔。
- **[退回字型]** 保留原本順序排在後面 — `googleFont.disabled` 的消費端外觀不變，除非裝置本身裝有 Noto Sans TC。
- **[版本]** 四段版號為非標準格式，不做版本檔同步。
- **[測試]** 錯誤是兩處固定字串不一致，歸納不出屬性；以例子測試比對載入的字型與全站規則。

## Acceptance Results
- G1 字型生效：新測試修正前 2 例失敗、修正後全過；playground 正式建置並開啟 CSP，載入 24 個分片（修正前在消費端網站量到 0 個），字型沒有錯誤也沒有被 CSP 擋，通過
- G2 退回：`googleFont.disabled` 為 true 時不對 Google 發出請求，文字正常顯示，通過
- 品質：lint 0 錯、typecheck 0 錯、測試 71 → 74 過（新增 3 例，既有測試未改），通過

## Deviations
- 停用情境以暫時修改 playground 設定建置，驗證後已還原。

## Impact Files
- `app/assets/css/tailwind.css:170` — 全站字型順序
- `app/assets/css/tailwind.css:23`（`--font-noto-sans-tc`）— `sans-serif` 去掉引號，恢復退回作用
- `tests/assets/googleFont.test.ts` — 新增

## Wiki Changes

| 頁面 | 日期 | 版本 | 變動 | Issue | PR |
|---|---|---|---|---|---|
| `environment.md` | 2026-12-25 | 4.7.1.3 | 全站文字優先使用載入的 Noto Sans TC | [#101](https://github.com/KNightING/camelot-nuxt-layer/issues/101) | [PR #102](https://github.com/KNightING/camelot-nuxt-layer/pull/102) |
