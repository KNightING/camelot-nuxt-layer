# Plan: 2612281421 - upgrade-nuxt-5-0-0-alpha-1
- Created: 2026-12-28
- Branch: feature/2612281421-upgrade-nuxt-5-0-0-alpha-1
- Issue: KNightING/camelot-nuxt-layer#104
- Milestone: 5.0.0.0
- Base Branch: 5.0.0.0
- Status: In Progress
- Completed: [Wait for Finish]

## Goals
- **G1** layer 與 playground 在 `nuxt@5.0.0-alpha.1` + Nitro v3 上可安裝、型別檢查、測試、建置、執行。
- **G2** 移除 Nuxt 5 已淘汰的寫法，不開 `nitroLegacy`、不用 `experimental` 開關退回 Nuxt 4 行為。
- **G3** 既有防護與資料不退步：安全標頭、CSP 來源、nonce、`useCookieProxy` 讀得回舊 cookie、`/api/health` 與 `/api/version` 回應。
- **G4** 消費端知道怎麼升：README 的必裝依賴與遠端 layer 載入方式更新，且實測過。

- **G5** 以 Nuxt 5 新特性取代重複的自製功能：CSP／nonce 改用內建 `csp` 與 `useCspNonce`，`useCookieProxy` 內部改用 `createUseCookie`，`useCurrentRoute` 標記淘汰。

不在範圍：`useBaseApi` 改用 `createUseFetch`（另案）、islands、`buildCache`、TypeScript 7。

## Acceptance / 驗收條件
- **A1 全部指令通過（G1）**
  - 基準：待量（升級前於同一 commit 跑一次 lint／typecheck／test／build）
  - 驗收方式：`pnpm install --frozen-lockfile`、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm generate`
  - 門檻：全部 exit 0；測試數不少於基準
  - 禁止的捷徑：不得刪除或跳過測試、不得以 `any`／`@ts-ignore` 壓過型別錯誤、不得關閉 `typedPages`
  - 實測：[Phase 4 回填]
- **A2 無本 repo 造成的 Nuxt 遷移警告（G2）**
  - 基準：不適用
  - 驗收方式：檢視 `pnpm build` 與 `pnpm dev` 輸出的 `NUXT_B*`／`NUXT_E*`；`git grep -n nitroLegacy -- nuxt.config.ts .playground`
  - 門檻：指向本 repo 檔案的警告 0 個；`nitroLegacy` 命中 0 次。第三方模組造成的（如 `NUXT_B9003`）逐一列名，不算失敗
  - 禁止的捷徑：不得調低 logLevel 或過濾輸出
  - 實測：[Phase 4 回填]
- **A3 資安標頭不退步（G3，資安驗收）**
  - 基準：待量（升級前以 `securityPlugin.enabled=true` 啟動正式建置，記錄 `/`、`/api/health`、不存在路徑的回應標頭與 nonce）
  - 驗收方式：升級後對同三個路徑實際發 request 比對；連發兩次確認 nonce 不同；確認 HTML 內 script／style／link 的 nonce 與標頭一致；`tests/server/securityPlugin.test.ts`
  - 門檻：CSP 以外的標頭全部存在且值相同；頁面 CSP 每個指令的來源與基準相同（順序與 nonce 值除外）；非頁面回應仍有 CSP；內文注入的 `<script>` 拿不到 nonce；`useCspNonce()` 在伺服器與瀏覽器回傳同一值；無 `X-Powered-By`；瀏覽器主控台無新增 CSP 違規
  - 禁止的捷徑：不得放寬 CSP 來源；CSP 以外的既有斷言不得改，只可改替身；`contentSecurityPolicy` 相關斷言隨該設定移除，等效檢查改由實際回應比對承擔
  - 實測：[Phase 4 回填]
- **A4 舊 cookie 可讀（G3）**
  - 基準：不適用
  - 驗收方式：新增單元測試，以 Nuxt 4 格式的值（物件、陣列、數字、布林、純字串、`"42"`）讀取，並驗證寫入後再讀相同
  - 門檻：全部還原為原值與原型別
  - 禁止的捷徑：無（預設之外）
  - 實測：[Phase 4 回填]
- **A5 畫面可用（G1）**
  - 基準：不適用
  - 驗收方式：瀏覽器開 playground 首頁與 `/page/1`，操作對話框、選單、日期、富文字編輯器，看主控台
  - 門檻：無 error、無 hydration 警告
  - 禁止的捷徑：無（預設之外）
  - 實測：[Phase 4 回填]
- **A6 消費端可載入（G4）**
  - 基準：不適用
  - 驗收方式：在 scratchpad 建最小 Nuxt 5 專案，依更新後的 README 以 `github:KNightING/camelot-nuxt-layer#<工作分支>` 引用並 build
  - 門檻：build 成功，頁面渲染出一個 Camelot 元件
  - 禁止的捷徑：不得裝 README 沒列的套件
  - 實測：[Phase 4 回填]

## Architecture
- **能不能不做或整個刪掉**：不能，升級本身就是目標。可刪的是 `securityPlugin.ts` 的 CSP 組字串與 nonce 注入（約 100 行，內建 `csp` 已涵蓋）；另有 `nitro.esbuild`（`nuxt.config.ts:144`）：Nitro v3 以 Rolldown 建置，該設定需換成等效寫法，否則 `--drop-code` 在伺服器端失效。
- 實作遵循 `kn-project-code-style`（TypeScript、Nuxt/Vue）。

| 主題 | 現況 | Nuxt 5 | 作法 |
|---|---|---|---|
| Nitro | 隨 nuxt 附帶 v2 | 專案自行安裝 | 加 `nitro` 3.x；`vue`、`vue-router` 也改為自行宣告 |
| 伺服器自動匯入 | 3 個檔案都依賴 | 預設關閉 | 從 `nuxt/server`、`nitro` 明確匯入 |
| 安全插件 | `beforeResponse` + `event.node.res` | `response` hook + Web `Headers` | 只留 CSP 以外的標頭；非頁面回應補固定的嚴格 CSP |
| CSP／nonce | 執行時組字串，正規式替整頁標籤補 nonce | 內建 `csp`，建置時編譯 | layer `nuxt.config.ts` 宣告 `csp.directives` 基底；消費端的陣列由 defu 合併而成追加 |
| cookie | `useCookie` 自動 JSON | 預設純字串 | `useCookieProxy` 內建相容 Nuxt 4 格式的 encode／decode，呼叫端仍可覆寫 |
| `$fetch` 選項型別 | `nitropack/types` 的 `NitroFetchOptions` | 該套件不再存在 | 改用 `nuxt/app` 的 `FetchOptions` |
| 設定檔載入 | jiti | Node 原生，不處理 `node_modules` 內的 `.ts` | layer 本機開發不需 jiti；遠端引用的消費端預期需裝 `jiti` 與 `giget`，以 A6 實測後寫進 README |
| 頁面型別 | 關 | `typedPages` 預設開 | 修正 `useCamelotRouter`、`useRouteWrapper`、playground 的型別錯誤 |

風險：
- `@nuxtjs/i18n` 10.8.0 依賴 h3 v1，靠 Nuxt 對模組自動套用的相容層執行；`@pinia/nuxt`、`@vueuse/nuxt`、`@nuxt/eslint`、`@nuxtjs/i18n` 都依賴 `@nuxt/kit` 4.x。第三方模組若無法在 alpha 上運作，停下回報，不自行 patch。
- `node_modules` 以 shamefully-hoist 平鋪，`h3`、`@nuxt/kit` 會有多版本並存；`@nuxt/kit` 須明確宣告為 5.0.0-alpha.1。
- alpha 階段仍會有破壞性變更，故 `nuxt`、`@nuxt/kit`、`nitro` 釘死版本，不用 `^`。

## Cross-Repo Scope
無（單一 repo）

## Contract / 介面契約
無（單一 repo）

## Impact Files
- `package.json:52` (`nuxt`) — 升至 `5.0.0-alpha.1`；新增 `nitro`、`vue`、`vue-router`、`@nuxt/kit`；`:22` `@nuxtjs/i18n` 10.8.0、`:23` `@pinia/nuxt` 1.0.4 與 `:53` `pinia` ^4.1.1（前者的 peer 要求）；`:25` `@vue/compiler-sfc` 與 vue 同版
- `pnpm-lock.yaml` — 連動更新
- `nuxt.config.ts:144` (`nitro.esbuild`) — 換成 Nitro v3 的等效 drop 設定
- `nuxt.config.ts` (`runtimeConfig.securityPlugin`) — 移除 `contentSecurityPolicy`、`useNonce`；新增頂層 `csp`
- `.playground/nuxt.config.ts:25` (`securityPlugin`) — 同步設定 `csp`
- `server/plugins/securityPlugin.ts:10,21,35,67-102` — 移除 CSP 與 nonce，其餘改寫為 Nitro v3 插件
- `app/composables/useCurrentRoute.ts:7` — 加 `@deprecated`
- `server/api/health/index.get.ts:1`、`server/api/version/index.get.ts:1` — 明確匯入
- `app/composables/useCookieProxy.ts:1,3,9` — 選項型別改 `UseCookieOptions`，保留 Nuxt 4 cookie 格式
- `app/composables/useBaseApi.ts:4,181,318,435` — 替換 `NitroFetchOptions`，調整 `useFetch` 泛型
- `app/composables/useCamelotRouter.ts:1,52,59`、`app/composables/useRouteWrapper.ts:1,9,15` — 型別化路由下的修正（以 typecheck 結果為準）
- `.playground/app/pages/page/[code].vue:40` (`route.params.code`) — 同上，僅在 typecheck 報錯時改
- `tests/server/securityPlugin.test.ts:33-61` (`respond`) — 只改替身以符合新 hook 與 event；斷言不動
- `tests/composables/useCookieProxy.test.ts` (new) — A4
- `tests/nuxt-stubs.ts:15`、`vitest.config.ts:21` — 補 `useCookie` 替身
- `README.md:46-60,84,95,172,184` — 必裝依賴、遠端 layer 載入方式、排查表、CSP 新舊設定對照
- `.kn-project/wiki/environment.md:26,58` — CSP 設定改寫
- `.kn-project/project.md`、`.kn-project/wiki/platform/architecture.md:15`、`.kn-project/wiki/dev/layer-integration.md:79`、`.kn-project/wiki/features/composables/useCookieProxy.md` — Phase 5 更新 Nuxt 版本與載入機制敘述

## Open Questions / 待確認事項
### Q1. milestone／版本分支 — 影響範圍：分支與 PR 目標
- [ ] 5.0.0-alpha.1.0　(建議)
- [x] 5.0.0.0
- [ ] 4.7.1.4
- [ ] 不指定
- **決議**：5.0.0.0　狀態：✅ 已確認

### Q2. 伺服器引擎 — 影響範圍：`server/`、`package.json`
- [x] Nitro v3，原生改寫　(建議)
- [ ] Nitro v3 + `nitroLegacy`
- [ ] 留在 Nitro v2
- **決議**：Nitro v3 原生改寫　狀態：✅ 已確認

### Q3. 驗收標準 — 影響範圍：完成的定義
- [x] 狂目標：零相容開關、零本 repo 警告，且遠端消費端實測可 build（A1–A6 全過）　(建議，理由：受影響的伺服器程式只有 3 檔，`experimental` 開關目前一個都沒用)
- [ ] 最低可接受：升級後 lint／typecheck／test／build 通過且資安標頭不退步（A1、A3）
- **決議**：狂目標（A1–A6 全過）　狀態：✅ 已確認

### Q4. CSP／nonce — 影響範圍：`securityPlugin`、`nuxt.config.ts`、消費端設定
- [x] 改用內建 `csp`，移除舊設定　(建議)
- [ ] 改用內建 `csp`，以模組轉換舊設定
- [ ] 這次不換
- **決議**：改用內建 `csp`，移除舊設定　狀態：✅ 已確認

## Manual Follow-ups / 人工收尾事項
- **[合併後]** 通知要試用的消費端改引用 `github:KNightING/camelot-nuxt-layer#5.0.0.0`，並依 README 補裝依賴 — 改各專案 `nuxt.config.ts` 的 `extends` — 消費端專案不在本 repo
- **[合併後]** 有設 `securityPlugin.contentSecurityPolicy`、`NUXT_SECURITY_PLUGIN_USE_NONCE` 或以 `NUXT_SECURITY_PLUGIN_ENABLED` 關閉 CSP 的消費端，改寫為 `csp` — 依 README 對照表 — 消費端專案不在本 repo
- **[上線前]** Nuxt 5 正式版釋出前不要把 `5.0.0.0` 併回 `main` — 以 `github:` 不帶 ref 引用的 Nuxt 4 專案會直接拿到 Nuxt 5 — 時機由人決定

## Key Decisions
- **[Q1]** milestone 與版本分支用 `5.0.0.0`，整個 alpha／beta／rc 期間共用 — 使用者選定。四段格式非標準，跳過版本檔同步（`package.json:4` 為 4.6.1.0，本就未同步）。
- **[Q2]** Nitro v3 原生改寫，不開相容層 — 使用者選定。
- **[Q3]** 採狂目標；完成後 commit + 開 PR — 使用者選定。
- **[Q4]** 以內建 `csp` 取代自製 CSP／nonce，移除 `contentSecurityPolicy` 與 `useNonce` — 使用者選定。理由：`useCspNonce()` 在伺服器端只讀內建 `csp` 的 nonce；現行正規式會替內文注入的 `<script>` 補 nonce 而放行。代價：CSP 建置時固定，環境變數不能再於執行時切換；內文與 `render:html` 插入的 script 不再自動取得 nonce。
- **[安全插件]** `securityPlugin` 保留 CSP 以外的標頭（內建 `csp` 不涵蓋）。
- **[整合主幹]** `main`（遠端無 dev 類分支）。
- **[AGENTS.md]** 已涵蓋 `.kn-project/`，不動。

## Git Completion Policy
- PR 以 `--base 5.0.0.0` 開出；commit 與 PR body 含 `Closes #<issue>`。
- PR 前先歸檔並更新 wiki，同一個 PR。

## References
- https://github.com/nuxt/nuxt/releases/tag/v5.0.0-alpha.1
- https://github.com/nuxt/nuxt/releases/tag/v5.0.0-alpha.0
- https://nuxt.com/docs/5.x/getting-started/upgrade
