# Plan: 2612250000 - noto-sans-tc-font-family
- Created: 2026-12-25
- Branch: fix/2612250000-noto-sans-tc-font-family
- Issue: KNightING/camelot-nuxt-layer#101
- Milestone: 4.7.1.3
- Base Branch: 4.7.1.3
- Status: In Progress
- Completed: [Wait for Finish]

## Goals
- **G1** 全站文字真的使用 layer 載入的 Noto Sans TC。目前載入後從未被套用，字型依裝置而異。
- **G2** 停用 Google 字型或載入失敗時，仍能退回裝置字型。

## Acceptance / 驗收條件
- **G1 字型生效**
  - 基準：全站規則第一順位是 `Noto Sans CJK TC`，載入的字型是 `Noto Sans TC`；頁面載入的字型分片 0 個
  - 驗收方式：`pnpm test` 新增一例，比對字型模組載入的字型與全站規則的第一順位；以正式建置的 playground 用瀏覽器檢查
  - 門檻：新測試修正前失敗、修正後通過；瀏覽器已載入的 Noto Sans TC 分片大於 0，沒有 CSP 阻擋
  - 禁止的捷徑：不得只在 playground 加樣式
  - 實測：[Phase 4 回填]
- **G2 退回**
  - 基準：停用後使用裝置字型
  - 驗收方式：以 `googleFont.disabled` 為 true 建置，瀏覽器檢查
  - 門檻：不對 Google 發出請求，文字正常顯示
  - 禁止的捷徑：無
  - 實測：[Phase 4 回填]
- **品質**
  - 基準：lint、typecheck、test 於動工前量測
  - 驗收方式：`pnpm lint`、`pnpm typecheck`、`pnpm test`
  - 門檻：不新增錯誤；既有測試不修改
  - 禁止的捷徑：不得停用規則
  - 實測：[Phase 4 回填]

## Architecture
- 全站規則改為 `"Noto Sans TC", "Noto Sans CJK TC", …`，原本的順序往後排，當作退回字型。
- `--font-noto-sans-tc` 的 `"sans-serif"` 加了引號，會被當成字型名稱而失效；改成不加引號。
- 影響：升級後消費端的文字外觀會改變，並開始下載字型分片（繁中短頁約 300–550 KB，長文約 1 MB，瀏覽器可快取一年）。

## Cross-Repo Scope
無（單一 repo）。

## Contract / 介面契約
無（單一 repo）。

## Impact Files
- `app/assets/css/tailwind.css:170` — 全站字型順序
- `app/assets/css/tailwind.css:23`（`--font-noto-sans-tc`）— 退回字型的引號
- `tests/assets/googleFont.test.ts` (new) — 載入的字型與全站規則一致
- `.kn-project/wiki/environment.md:17` — `googleFont.disabled` 說明補上停用後的字型

## Open Questions / 待確認事項
無。字型來源維持 Google Fonts，使用者已決定。

## Manual Follow-ups / 人工收尾事項
- 合併後：把版本分支併回 `main` 並發布 tag `4.7.1.3` — 發版由使用者執行。

## Key Decisions
- **[修改位置]** 改 layer 而非消費端 — 使用者選擇；載入與套用的名稱不一致，錯在 layer。
- **[字型來源]** 維持 Google Fonts — 使用者選擇；檔案可長期快取，不增加消費端伺服器負擔。
- **[版本]** 四段版號為非標準格式，不做版本檔同步。

## Git Completion Policy
- commit 與 PR 內文都含 `Closes #${N}`；PR 前先歸檔並更新 wiki；完成時 rebase base 分支並以 `--force-with-lease --force-if-includes` 更新工作分支。

## References
- `modules/googleFont.ts`
