# 2612281640 - unify-ssr-dockerfiles

- Created: 2026-12-28 / Archived: 2026-12-28
- Issue: KNightING/camelot-nuxt-layer#104
- Milestone: 5.0.0.0 / Base Branch: 5.0.0.0

## Summary
`Dockerfile.ssr` 改為與 `Dockerfile` 完全一致，並以 podman 在 Nuxt 5 上完成三個 Dockerfile 的首次實際驗證。

## Cross-Repo Scope
無（單一 repo）

## Key Decisions
- **[基準]** 以 `Dockerfile` 為準：它在 2026-10-06 手動修正過，`Dockerfile.ssr` 沒有跟上。
- **[.npmrc]** 不複製。`shamefullyHoist` 由 `pnpm-workspace.yaml` 提供；專案沒有 `.npmrc` 時 COPY 會失敗。
- **[SPA]** `Dockerfile.spa` 同樣不再複製 `.npmrc`；仍保留 `--ignore-scripts`。
- **[兩份都留]** 避免影響引用 `Dockerfile.ssr` 的專案。
- **[Bun]** 暫不採用，執行階段維持 Node。

## Acceptance Results
- SSR 映像：以消費端測試專案建置並啟動，首頁由伺服器渲染、CSP nonce、靜態檔與版本 API 皆正常，瀏覽器可互動，通過
- SPA 映像：在沒有 `.npmrc` 的專案建置並啟動，首頁與深層路由回 200，瀏覽器可互動，通過
- 本 repo 的安裝階段（`--target deps`）：`postinstall` 正常執行，通過

## Deviations
- 首次建置 SSR 失敗：網路慢，rolldown 的 Linux 執行檔下載失敗。它是選用相依，pnpm 不會中止，之後才報 `Cannot find native binding`。測試專案設定 `fetchTimeout` 與 `networkConcurrency` 後通過，Dockerfile 未改。
- 本 repo 的產物在 `.playground/.output`，無法直接用這些 Dockerfile 完整建置，因此以消費端專案驗證。

## Impact Files
- `Dockerfile` — 更新過時的 `.npmrc` 與 Rollup 註解
- `Dockerfile.ssr` — 與 `Dockerfile` 一致
- `Dockerfile.spa` — 不再複製 `.npmrc`，更正註解
