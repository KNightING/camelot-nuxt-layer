# Plan: 2612242241 - security-headers-and-node-26-15-1
- Created: 2026-12-24
- Branch: fix/2612242241-security-headers-and-node-26-15-1
- Issue: KNightING/camelot-nuxt-layer#96
- Milestone: 4.7.1.2
- Base Branch: 4.7.1.2
- Status: In Progress
- Completed: [Wait for Finish]

## Goals
1. 補齊弱掃（ZAP）指出 layer 缺少的安全標頭，全部可由消費端以 `runtimeConfig.securityPlugin` 調整。
2. 修正 `'wasm-unsafe-eval'` 放錯指令、實際沒有作用的問題，讓頁面與 worker 能執行 WASM。
3. 三個範例 Dockerfile 的 Node 升到 26.15.1，修補 CVE-2026-143945（`JSON.parse()` 記憶體毀損，Critical）。

## Acceptance / 驗收條件
- **G1 安全標頭**
  - 基準：現況回應沒有 `form-action`、`base-uri`、`Permissions-Policy`、`Cross-Origin-Opener-Policy`、`Cross-Origin-Resource-Policy`，且帶 `X-Powered-By: Nuxt`
  - 驗收方式：`pnpm test`；暫時啟用插件建置 playground，以 `curl -D -` 檢查 `/`、`/api/version`、一支 `/_nuxt/*.js`
  - 門檻：三個路徑都有 5 項新設定的預設值、都沒有 `X-Powered-By`；測試涵蓋預設值、消費端設定、以空字串停用；既有測試全過
  - 禁止的捷徑：不得改動既有測試；playground 的插件開關不得留在 commit 內
  - 實測：[Phase 4 回填]
- **G2 WASM**
  - 基準：現行 CSP 下，頁面、blob worker、URL worker 編譯 WASM 三者皆被擋（2026-12-24 於瀏覽器實測）
  - 驗收方式：在瀏覽器以建置後的實際回應標頭重跑同三種情境，另測 JavaScript `eval`
  - 門檻：WASM 三者皆可執行；`eval` 仍被擋
  - 禁止的捷徑：不得加入 `'unsafe-eval'`
  - 實測：[Phase 4 回填]
- **G3 Node 26.15.1**
  - 基準：三個 Dockerfile 皆為 `26.15.0-alpine`
  - 驗收方式：`grep -n "^ARG NODE_VERSION" Dockerfile Dockerfile.ssr Dockerfile.spa`；`podman run --rm node:26.15.1-alpine node -v`；完整建置 `Dockerfile.ssr`
  - 門檻：三處皆為 `26.15.1-alpine`；映像回報 `v26.15.1`；`Dockerfile.ssr` 建置成功（若因既有問題失敗，照實回報並附原因）
  - 禁止的捷徑：無（預設那條之外）
  - 實測：[Phase 4 回填]
- **G4 品質**
  - 基準：lint 0 錯、typecheck 0 錯、測試 65 項全過（2026-12-24 動工前實測）
  - 驗收方式：`pnpm lint`、`pnpm typecheck`
  - 門檻：不新增錯誤
  - 禁止的捷徑：不得新增 lint 或型別忽略註解
  - 實測：[Phase 4 回填]

## Architecture
實作遵守 `kn-project-code-style`。

`runtimeConfig.securityPlugin` 新增設定：

| 設定鍵 | 預設值 | 送出內容 | 消費端設定的效果 |
|---|---|---|---|
| `contentSecurityPolicy.formAction` | `[]` | `form-action 'self'` | 追加來源 |
| `contentSecurityPolicy.baseUri` | `[]` | `base-uri 'self'` | 追加來源 |
| `permissionsPolicy` | `{ camera: [], microphone: [], geolocation: [] }` | `camera=(), microphone=(), geolocation=()` | 每項功能一個陣列；空陣列為全關，`camera: ['self']` 為只開放本站；可增加其他功能名稱 |
| `crossOriginOpenerPolicy` | `'same-origin-allow-popups'` | 同名標頭 | 覆寫；空字串為不送 |
| `crossOriginResourcePolicy` | `'same-origin'` | 同名標頭 | 覆寫；空字串為不送 |

- `permissionsPolicy` 的來源：`self` 與 `*` 原樣輸出，網址加雙引號；也接受 CSP 寫法 `'self'`（含單引號）。
- `X-Powered-By` 在 `beforeResponse` 以 `removeHeader` 移除，不設開關。
- `'wasm-unsafe-eval'` 由 `worker-src` 移到 `script-src`，nonce 與非 nonce 模式都加。它只放行 WASM 編譯，不放行 JavaScript 的 `eval`。
- Docker 只改 `ARG NODE_VERSION` 預設值，結構、pnpm 與 nginx 版本不動。

## Cross-Repo Scope
無（單一 repo）

## Contract / 介面契約
無（單一 repo）

## Impact Files
- `server/plugins/securityPlugin.ts:76` (`header`) — 加三個標頭並移除 `X-Powered-By`
- `server/plugins/securityPlugin.ts:134` (`worker`、`script`) — 移動 `'wasm-unsafe-eval'`
- `server/plugins/securityPlugin.ts:157` (`getCspString`) — 加 `form-action`、`base-uri`
- `nuxt.config.ts:105` (`runtimeConfig.securityPlugin`) — 新設定的預設值
- `tests/server/securityPlugin.test.ts` (new) — 此插件目前沒有測試
- `Dockerfile:3` (`ARG NODE_VERSION`) — `26.15.0-alpine` → `26.15.1-alpine`
- `Dockerfile.ssr:3` (`ARG NODE_VERSION`) — 同上
- `Dockerfile.spa:10` (`ARG NODE_VERSION`) — 同上
- `.kn-project/wiki/environment.md:20`、`:30` — 新設定鍵，並更正 `script`、`worker` 的基底來源

## Open Questions / 待確認事項
無

## Manual Follow-ups / 人工收尾事項
- **[合併後]** 重建並重新部署以這三個 Dockerfile（或其複本）建置的服務 — 用新映像重新建置後重啟容器；已複製到其他專案的 Dockerfile 要自行把 `NODE_VERSION` 改為 `26.15.1-alpine` — 其他專案與部署環境不在本 repo
- **[合併後]** 升級本機 Node（目前 v26.13.0，同樣受 CVE-2026-143945 影響）至 26.15.1 以上 — 用你安裝 Node 的工具升級，再以 `node -v` 確認 — 屬個人電腦環境
- **[上線前]** 消費端升級 layer 後，重測外站登入、付款彈窗與送往外站的表單 — 送往外站的表單需在 `formAction` 加上該網域；若本站是被外站以彈窗開啟（例如 91APP 登入），先向對方確認，必要時把 `crossOriginOpenerPolicy` 設為空字串 — 需要各專案的實際環境與第三方確認

## Key Decisions
- **[Milestone]** 使用者選定 4.7.1.2（Patch+1，自 release／tag 4.7.1.1 起算）；版本分支沿用既有形態，同名、不帶 `v`。四段為非標準格式，不做版本檔檢查與同步。
- **[不拆分]** Docker 與安全標頭沒有檔案重疊也無相依，已建議拆成兩份；使用者選擇合成一份。
- **[WASM]** 使用者選擇移到 `script-src`，讓 WASM 真正可用。
- **[設定方式]** 使用者要求新項目都能用 config、比照現行 CSP 鍵設定。
- **[Opener 預設值]** 採 `same-origin-allow-popups` 而非弱掃建議的 `same-origin`，因 layer 支援 Google Pay，後者會切斷付款彈窗。ZAP 是否接受此值未驗證；不用彈窗的專案可自行設為 `same-origin`。
- **[不納入]** `style-src 'unsafe-inline'`、Cross-Origin-Embedder-Policy、Google Fonts 完整性驗證：前兩項易破版或擋外部資源；字型已有 `googleFont.disabled` 可用。

- **[完成後]** commit + 開 PR（使用者核准計畫時同意）。
- **[測試]** `'wasm-unsafe-eval'` 的錯誤是固定字串放錯指令，沒有輸入可變，歸納不出屬性；以例子測試加瀏覽器實測把關，不為此引入 `fast-check`。

## Git Completion Policy
- PR 以 `--base 4.7.1.2` 建立；commit 與 PR body 含 `Closes #N`。
- 要求 PR 即先歸檔、更新 wiki，再建 PR，全部在同一個 PR。

## References
- [Node.js 26.15.1 公告（CVE-2026-143945）](https://nodejs.org/zh-tw/blog/vulnerability/december-2026-json-parse-vulnerability)
