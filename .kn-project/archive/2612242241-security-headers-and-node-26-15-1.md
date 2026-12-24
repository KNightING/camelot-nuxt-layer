# 2612242241 - security-headers-and-node-26-15-1

- Created: 2026-12-24 22:41 / Archived: 2026-12-24 22:49
- Issue: KNightING/camelot-nuxt-layer#96
- Milestone: 4.7.1.2 / Base Branch: 4.7.1.2

## Summary
補齊 layer 缺少的安全標頭並全部可由設定調整，讓 WASM 在預設 CSP 下可以執行，三個範例 Dockerfile 的 Node 升到 26.15.1。
起因是弱掃（ZAP）指出缺少 form-action、base-uri、Permissions-Policy、Cross-Origin-Opener-Policy、Cross-Origin-Resource-Policy，且露出 X-Powered-By；另外 `'wasm-unsafe-eval'` 放在 worker-src，瀏覽器不採用。
Node 升級修補 CVE-2026-143945（`JSON.parse()` 記憶體毀損，Critical，26.x 至 26.15.0 受影響）。

## Cross-Repo Scope
無（單一 repo）

## Key Decisions
- **[Milestone]** 4.7.1.2（Patch+1，自 4.7.1.1 起算）；四段為非標準格式，不做版本檔同步。
- **[不拆分]** 已建議把 Docker 與安全標頭拆成兩份計畫；使用者選擇合成一份。
- **[WASM]** `'wasm-unsafe-eval'` 移到 script-src，頁面與 worker 都能執行 WASM；不放行 JavaScript 的 eval。
- **[設定方式]** 新項目都放在 `runtimeConfig.securityPlugin`：`formAction`、`baseUri` 追加來源；`permissionsPolicy` 每項功能一個來源陣列；兩個跨來源標頭為覆寫，空字串停用。
- **[Opener 預設值]** 採 `same-origin-allow-popups` 而非弱掃建議的 `same-origin`，後者會切斷 Google Pay 彈窗。ZAP 是否接受此值未驗證。
- **[不納入]** `style-src 'unsafe-inline'`、Cross-Origin-Embedder-Policy、Google Fonts 完整性驗證：前兩項易破版或擋外部資源；字型已有 `googleFont.disabled` 可用。
- **[測試]** WASM 的錯誤是固定字串放錯指令，歸納不出屬性；以例子測試加瀏覽器實測把關。
- **[完成後]** commit + 開 PR。

## Acceptance Results
- G1 安全標頭：`/`、`/api/version`、`/_nuxt/*.js` 皆有 5 項新設定且無 X-Powered-By／原本全缺 → 建置後 curl 三個路徑與 404 頁皆符合，消費端覆寫與追加也生效，通過
- G2 WASM：頁面、blob worker、URL worker 可執行且 eval 仍被擋／原本三者皆被擋 → 瀏覽器實測三者可執行、eval 三者皆被擋，通過
- G3 Node：三處皆為 26.15.1-alpine／26.15.0-alpine → 三處已改、映像回報 v26.15.1；`Dockerfile.ssr` 的安裝與 `pnpm build` 成功，建置階段映像能啟動服務；最後的複製步驟失敗（既有問題，見 Deviations），部分通過
- G4 品質：不新增錯誤／lint 0 錯、typecheck 0 錯、測試 65 過 → lint 0 錯、typecheck 0 錯、測試 71 過（新增 6 項，既有測試未改），通過

## Deviations
- `Dockerfile.ssr` 在本 repo 無法完整建置：`Dockerfile.ssr:44` 複製 `/app/.output`，但本 repo 的 `pnpm build` 產物在 `.playground/.output`。這是給消費端專案用的範例，路徑早已如此，與 Node 版本無關，本次未改；改以建置階段的映像啟動服務驗證。
- `Dockerfile` 與 `Dockerfile.spa` 只改版本號，未各自完整建置。

## Impact Files
- `server/plugins/securityPlugin.ts:79` (`header`) — 三個新標頭、空字串停用、移除 X-Powered-By
- `server/plugins/securityPlugin.ts` (`getPermissionsPolicyString`、`getCspString`) — 組出 Permissions-Policy；加 form-action、base-uri；移動 wasm-unsafe-eval
- `nuxt.config.ts:105` (`runtimeConfig.securityPlugin`) — 新設定的預設值
- `tests/server/securityPlugin.test.ts` — 新增，插件的第一份測試
- `Dockerfile:3`、`Dockerfile.ssr:3`、`Dockerfile.spa:10` (`ARG NODE_VERSION`) — `26.15.0-alpine` → `26.15.1-alpine`
- `.kn-project/wiki/environment.md` — 新設定鍵與基底來源更正

## Wiki Changes

| 頁面 | 日期 | 版本 | 變動 | Issue | PR |
|---|---|---|---|---|---|
| `environment.md` | 2026-12-24 | 4.7.1.2 | 補齊安全標頭設定並更正 WASM 的 CSP 指令 | [#96](https://github.com/KNightING/camelot-nuxt-layer/issues/96) | [PR #97](https://github.com/KNightING/camelot-nuxt-layer/pull/97) |
