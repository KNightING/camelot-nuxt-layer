# 2612281700 - rename-package-camelot-nuxt-layer

- Created: 2026-12-28 / Archived: 2026-12-28
- Issue: KNightING/camelot-nuxt-layer#104
- Milestone: 5.0.0.0 / Base Branch: 5.0.0.0

## Summary
套件名稱由 `camelot-nuxt3-layer` 改為 `camelot-nuxt-layer`，與 repo 一致。`version` 由 `4.6.1.0` 改為 `5.0.0.0`。

## Cross-Repo Scope
無（單一 repo）

## Key Decisions
- **[範圍]** 只改 Nuxt 5 分支，隨 5.0.0.0 發佈；Nuxt 4 版維持舊名（使用者決定）。

## Acceptance Results
- 舊名稱在程式與現行文件中的引用：5 處 → 0 處；鎖定檔安裝、lint、typecheck、測試、build 皆通過

## Deviations
無

## Impact Files
- `package.json`、`README.md`、`.kn-project/project.md` — 套件名稱與版本

## Wiki Changes

| 頁面 | 日期 | 版本 | 變動 | Issue | PR |
|---|---|---|---|---|---|
| `platform/architecture.md` | 2026-12-28 | 5.0.0.0 | 套件名稱改為 camelot-nuxt-layer | [#104](https://github.com/KNightING/camelot-nuxt-layer/issues/104) | — |
