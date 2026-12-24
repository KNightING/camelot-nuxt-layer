# Tasks for 2612242241

## Phase 1 — Node 映像升級
- [ ] 三個 Dockerfile 的 `NODE_VERSION` 改為 `26.15.1-alpine`
- [ ] 確認映像版本並完整建置 `Dockerfile.ssr`

## Phase 2 — 安全標頭與 WASM
- [ ] 量基準：更新本機相依套件後跑 lint、typecheck、test
- [ ] `nuxt.config.ts` 加新設定的預設值
- [ ] `securityPlugin.ts` 加標頭與 CSP 指令、移除 `X-Powered-By`、移動 `'wasm-unsafe-eval'`
- [ ] 新增 `tests/server/securityPlugin.test.ts`

## Phase 3 — 驗證與文件
- [ ] 建置 playground，以 curl 檢查標頭、以瀏覽器檢查 WASM 與 eval
- [ ] lint、typecheck、test 全部重跑
- [ ] 更新 `.kn-project/wiki/environment.md`
