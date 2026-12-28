# Tasks for 2612281421

## Phase 1 — 量基準
- [ ] 升級前跑 lint／typecheck／test／build，記錄結果與測試數
- [ ] 啟用 `securityPlugin` 跑正式建置，記錄三個路徑的標頭（A3）

## Phase 2 — 依賴升級，能安裝與 prepare
- [ ] 更新 `package.json` 與 lockfile，確認 vue、vue-router、`@nuxt/kit` 解析到預期版本
- [ ] `nuxt.config.ts` 換掉 `nitro.esbuild`，確認 `--drop-code` 對伺服器端仍有效

## Phase 3 — 程式改寫
- [ ] CSP／nonce 改用內建 `csp`，移除 `contentSecurityPolicy`、`useNonce`
- [ ] `server/` 三個檔案改用 `nuxt/server` 與 `nitro`，同步調整測試
- [ ] `useCookieProxy` 改用 `createUseCookie` 並相容 Nuxt 4 cookie，加測試
- [ ] `useCurrentRoute` 標記淘汰
- [ ] 確認 `pinia-plugin-persistedstate` 的 cookie 儲存在新 `useCookie` 下仍正確
- [ ] `useBaseApi` 型別與泛型
- [ ] 修正 `typedPages` 造成的型別錯誤

## Phase 4 — 驗證
- [ ] A1–A5
- [ ] 推送工作分支後以最小消費端專案驗 A6，回寫 README

## Phase 5 — 歸檔與 PR
- [ ] 更新 wiki、`project.md`，歸檔後開 PR（base `5.0.0.0`）
