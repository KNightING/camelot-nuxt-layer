# Project: Camelot Nuxt Layer

## Overview
**Camelot Nuxt Layer** 是一個以 Nuxt Layer 形式封裝的 UI 元件函式庫，提供可複用的 Vue 3 元件、Composables、Pinia Stores 及 Nuxt 模組，供各類 Nuxt 5 應用程式作為 Base Layer 使用。

**套件名稱**: `camelot-nuxt3-layer`（版本以 `../package.json` 為準，撰寫時為 `4.5.2.0`）

---

## Core Technologies
- **框架**: Nuxt 5（alpha）+ Nitro v3 + Vue 3 (Composition API, `<script setup>`)
- **樣式**: Tailwind CSS v4 (主題定義於 `app/assets/css/tailwind.css`)
- **狀態管理**: Pinia + pinia-plugin-persistedstate
- **多語系**: @nuxtjs/i18n。Layer 的 `nuxt.config.ts` 宣告 `locales: []`，**語系全部由消費端註冊**（CLDR 代碼如 `zh-Hant-TW`、`zh-Hans-CN`），完整範例見 `.playground/i18n/`。Layer 目錄下的 `en` / `zh` 基底字典目前不會被註冊，詳見 [i18n wiki](./wiki/platform/i18n-locales.md)
- **日期處理**: date-fns
- **圖示**: unplugin-icons (Material Symbols)
- **工具集**: @vueuse/core, @vueuse/nuxt
- **套件管理**: pnpm

---

## Directory Structure

```
camelot-nuxt-layer/
├── app/
│   ├── assets/css/          # Tailwind v4 主題 & 全域樣式
│   ├── components/Camelot/  # UI 元件（36 個）
│   │   └── Internal/        # 共用內部元件（Calendar）
│   ├── composables/         # 共用 Composables（40+ 個）
│   ├── middleware/          # Nuxt Middleware
│   ├── plugins/             # Nuxt Client Plugins
│   └── types/               # 僅瀏覽器端成立的型別（含 DOM 型別、provide/inject 上下文）
├── i18n/locales/            # 語言包基底 (en, zh)；區域語系範例在 .playground/i18n/locales/
├── modules/                 # 自訂 Nuxt 模組 (tappay, googleFont...)
├── server/
│   ├── api/                 # Nitro API Endpoints
│   └── plugins/             # Nitro Server Plugins (securityPlugin)
├── shared/types/            # 跨環境資料契約（不得含 DOM 型別）
└── .kn-project/         # AI 治理文件
```

---

## Current Modules

| Module | Path | Description |
| :--- | :--- | :--- |
| UI Components | `app/components/Camelot/` | 核心 UI 元件，涵蓋表單（Input, Select, Date）、對話框/側欄（Dialog, BottomSheet, Drawer, Popup）、版面/資料/導覽（Tree, Table, Menu）、動畫（Reveal, Ripple, Skeleton）、日期選擇（DateV2, DateRangeV2）；支援 Material、Cupertino、Sci-Fi、Tactile、**Aqua（Frosted Glass，預設）** 五種主題。詳見 [主題系統 wiki](./wiki/platform/theme-system.md) |
| Internal Components | `app/components/Camelot/Internal/` | DateV2/DateRangeV2 共用日曆核心（Calendar）、Tree 遞迴節點（TreeNode）、Menu 遞迴項目（MenuItem） |
| Composables | `app/composables/` | 40+ 個共用 Composables，涵蓋 API 封裝、路由管理、色彩主題、表單驗證、串流請求等 |
| Theme Manager | `app/composables/useCamelotTheme` | 全域風格選擇的狀態管理（預設主題 = aqua） |
| Nuxt Modules | `modules/` | `tappay`（條件注入 TapPay SDK）、`googleFont`（Noto Sans TC）、`buildHook`、`echartModule`（ECharts 整合）、`nonPageCsp`（非頁面回應的 CSP） |
| Server | `server/` | `securityPlugin`（CSP 以外的安全 HTTP 標頭；CSP 與 nonce 由 Nuxt 內建 `csp` 負責）、`api/version`（`GET /api/version`） |

---

## Wiki Quick Links

| 分類 | 連結 |
| :--- | :--- |
| 📋 Wiki 首頁 | [wiki/index.md](./wiki/index.md) |
| 🏗️ 專案架構 | [wiki/platform/architecture.md](./wiki/platform/architecture.md) |
| 🎨 主題系統（五風格） | [wiki/platform/theme-system.md](./wiki/platform/theme-system.md) |
| 🗓️ 日期選擇器系統 | [wiki/features/calendar.md](./wiki/features/calendar.md) |
| 🎨 色彩主題系統 | [wiki/platform/color-scheme.md](./wiki/platform/color-scheme.md) |
| 🚨 錯誤處理系統（佇列 + 轉換器） | [wiki/platform/error-handling.md](./wiki/platform/error-handling.md) |
| 📦 Layer 整合與必裝依賴 | [wiki/dev/layer-integration.md](./wiki/dev/layer-integration.md) |
| ⚙️ 環境變數 | [wiki/environment.md](./wiki/environment.md) |

---

## Active Plans
請參閱 [plans.md](./plans.md) 查看執行中計畫。

---

## 全域規則
- appFlow: false — 本專案為 UI 元件庫，不維護 app-flow 畫面流程紀錄（2026-09-16 決定，不再詢問）。

## 版本紀錄
只記併回主幹，發佈狀態以 GitHub Release 為準。

- 4.7.1.3 — 併回主幹 2026-12-25（全站文字改為優先使用 layer 載入的 Noto Sans TC，先前載入後從未被套用）
- 4.7.1.2 — 併回主幹 2026-12-24（補齊安全標頭並可由設定調整，WASM 在預設 CSP 下可執行，Docker 映像 Node 升至 26.15.1 修補 CVE-2026-143945；Cupertino 選單與選擇器面板改為毛玻璃）
- 4.7.1.1 — 併回主幹 2026-12-10（Docker 映像 Node 由 26.12.1 升至 26.15.0，安全性釋出）
- 4.7.1.0 — 併回主幹 2026-12-01（nuxt 4.7.0 升級到 4.7.1，一併升級 12 個 Patch/Minor 套件；@nuxt/cli 升至 4.1.1）
- 4.7.0.0 — 併回主幹 2026-11-24（nuxt 4.6.4 升級到 4.7.0，含安全性修正；一併升級 19 個 Patch/Minor 套件；@nuxt/cli 升至 4.1.0）
- 4.6.4.2 — 併回主幹 2026-11-12（新增 tactile 主題與 CamelotScheduler 行事曆／排班表，補步進器、大數字、可選取標籤、行內日曆，修正 Windows 測試路徑）
- 4.6.4.0 — 併回主幹 2026-11-04（nuxt 4.6.3 升級到 4.6.4，安全性釋出；@nuxt/cli 升至 4.0.3）
- 4.6.3.1 — 併回主幹 2026-10-30（Patch/Minor 套件升級並 dedupe prosemirror，浮層改用 CSS Anchor Positioning 消除跟隨延遲）
- 4.6.3.0 — 併回主幹 2026-10-30（nuxt 4.6.2 升級到 4.6.3，含 5 項 GHSA 安全性修正）
- 4.6.2.0 — 併回主幹 2026-10-22（nuxt 4.6.1 升級到 4.6.2，Dockerfile 釘選 Node 26.12.1）
- 4.6.1.0 — 併回主幹 2026-10-10（nuxt 4.6.0 升級到 4.6.1，layer 版本改為 4.6.1.0）
