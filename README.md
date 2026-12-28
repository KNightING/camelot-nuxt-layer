# Camelot Nuxt Layer

以 **Nuxt 5 Layer** 形式封裝的 UI 元件函式庫，為多個專案提供統一的 UI 元件系統（Camelot UI）、Composables、狀態管理（Pinia）、多語系（i18n）與樣式核心（Tailwind CSS v4）。

> 套件名稱 `camelot-nuxt3-layer`。**版本、依賴版本一律以 [`package.json`](./package.json) 為準**，本文件不重複標示版本號。

## 🚀 技術棧

| 項目 | 內容 |
| :--- | :--- |
| 框架 | Nuxt 5（alpha）+ Nitro v3 + Vue 3（Composition API、`<script setup>`） |
| 執行環境 | Node.js `^22.22.0 \|\| ^24.15.0 \|\| >=26`（Nuxt 5 的要求） |
| 樣式 | Tailwind CSS v4（主題定義於 `app/assets/css/tailwind.css`） |
| 狀態管理 | Pinia + `pinia-plugin-persistedstate` |
| 多語系 | `@nuxtjs/i18n`（Layer 提供 `en` / `zh` 語言層級基底） |
| 日期處理 | date-fns |
| 富文本 | TipTap |
| 圖示 | unplugin-icons（Material Symbols / IC） |
| 工具集 | VueUse、change-case |
| 套件管理 | pnpm |

---

## 📦 在專案中使用

### 1. 設定 `nuxt.config.ts`

```ts
export default defineNuxtConfig({
  extends: [
    // Nuxt 5 版在 5.0.0.0 分支；不帶分支名會取得 main 的 Nuxt 4 版
    'github:KNightING/camelot-nuxt-layer#5.0.0.0',
  ],
})
```

### 2. 安裝必要依賴（**必裝，非選配**）

> [!IMPORTANT]
> `extends: ['github:...']` 由 c12/giget 將 Layer 原始碼抓進消費端的 `.c12/` 目錄，**該目錄不會安裝 Layer 自己的依賴**。Layer 的程式碼是沿著 `node_modules` 向上解析到**消費端專案**的。
>
> 因此以下被 Layer 原始碼直接 import 的套件，**消費端必須自行宣告**。少裝任何一項都不會在安裝階段報錯，而是**等到用到該元件被編譯時才爆**（延遲失敗，最難排查）。

```jsonc
{
  "devDependencies": {
    "@nuxt/eslint": "^1.17.0",
    "@nuxt/kit": "5.0.0-alpha.1",   // 與 nuxt 同版
    "@nuxtjs/i18n": "^10.8.0",
    "@pinia/nuxt": "^1.0.4",
    "@vueuse/nuxt": "^15.1.0",
    "giget": "^3.3.0",              // 必要：下載 github: 來源的 Layer
    "jiti": "^2.7.0",               // 必要：載入 Layer 的 .ts 設定與模組
    "nitro": "3.0.26122300",        // 必要：Nuxt 5 不再附帶伺服器引擎
    "nuxt": "5.0.0-alpha.1",
    "typescript": "^6.0.0",
    "unplugin-icons": "^24.0.1",
    "unplugin-vue-components": "^32.1.0"
  },
  "dependencies": {
    "@iconify-json/ic": "^1.2.4",
    "@iconify-json/material-symbols": "^1.2.101",
    "@tailwindcss/vite": "^4.3.5",  // 必要：Layer 的 nuxt.config.ts 直接 import
    "@tiptap/core": "^3.35.1",
    "@tiptap/extension-image": "^3.35.1",
    "@tiptap/extension-link": "^3.35.1",
    "@tiptap/extension-placeholder": "^3.35.1",
    "@tiptap/pm": "^3.35.1",
    "@tiptap/starter-kit": "^3.35.1",
    "@tiptap/vue-3": "^3.35.1",
    "@vueuse/components": "^15.1.0",
    "@vueuse/core": "^15.1.0",
    "@vueuse/integrations": "^15.1.0",
    "change-case": "^5.4.4",
    "date-fns": "^4.4.0",
    "pinia": "^4.1.1",
    "pinia-plugin-persistedstate": "^4.7.1",
    "tailwindcss": "^4.3.5",
    "vue": "^3.5.48",               // Nuxt 5 起由專案自行宣告
    "vue-router": "^5.7.7"
  }
}
```

`nuxt`、`@nuxt/kit`、`nitro` 在 alpha 階段仍會有破壞性變更，請釘死版本，不要加 `^`。

各套件的來源對照：

| 套件 | 被誰 import |
| :--- | :--- |
| `@tailwindcss/vite` | Layer 的 `nuxt.config.ts`（載入 Layer config 當下就需要） |
| `@nuxt/kit` | `modules/buildHook.ts`、`modules/echartModule.ts`、`modules/nonPageCsp.ts`、`modules/tappay.ts` |
| `nitro` | `server/plugins/securityPlugin.ts`，以及 Nuxt 的伺服器建置 |
| `giget`、`jiti` | 不被 import；Nuxt 用來下載與載入 `github:` 來源的 Layer |
| `@tiptap/*` | `app/components/Camelot/RichTextEditor.vue` |
| `date-fns` | 日期元件（`DateV2` / `DateRangeV2` / `TimeV2`）與相關 composables |
| `change-case` | composables |
| `@iconify-json/material-symbols`、`@iconify-json/ic` | 元件內的 `~icons/...` 虛擬模組 |
| `pinia`、`pinia-plugin-persistedstate`、`@vueuse/*` | stores 與 composables |

### 3. 常見整合失敗與排查

| 症狀 | 原因 | 解法 |
| :--- | :--- | :--- |
| `pnpm dev` 啟動即中止：`Cannot find module '@nuxt/kit'` | `modules/*.ts` 直接 import `@nuxt/kit`。pnpm 嚴格 `node_modules` 不提升傳遞依賴，消費端未直接宣告時解析不到。 | 在消費端 `package.json` 明確加入 `@nuxt/kit`。 |
| 某個頁面/元件首次渲染時才報 Cannot find module | Layer 依賴不隨 `extends` 安裝，缺的套件要到該元件被編譯時才觸發解析。 | 對照上方必裝清單補齊，別只裝報錯的那一個。 |
| 建置中止：`NUXT_B5018` … needs the giget package | 消費端缺 `giget`。 | 安裝 `giget`。 |
| 警告 `NUXT_B8023` … was loaded through jiti | 消費端沒有宣告 `jiti`，目前用的是別的套件帶進來的副本，隨時可能消失。 | 安裝 `jiti`。 |
| Tailwind 樣式完全沒套用 | 消費端缺 `@tailwindcss/vite` 或 `tailwindcss`。 | 兩者都要裝。 |

---

## 🌍 i18n 語系配置

Layer 只提供**語言層級基底**（`i18n/locales/en.json`、`zh.json`，`zh` 為繁體），區域語系（CLDR 代碼如 `zh-Hant-TW`、`zh-Hans-CN`）由消費端註冊並 fallback 回基底。Layer 自身的 `nuxt.config.ts` 宣告 `locales: []`、`defaultLocale: undefined`，由消費端決定。

消費端 `nuxt.config.ts` 範例：

```ts
export default defineNuxtConfig({
  i18n: {
    locales: [
      { name: 'English', code: 'en-US', language: 'en-US', file: 'en-US.json' },
      // 區域語系需排在通用基底之前：
      // 瀏覽器語系（如 zh-TW）以語言前綴比對時，取清單中第一個命中者
      { name: '正體中文（台灣）', code: 'zh-Hant-TW', language: 'zh-Hant-TW', file: 'zh-Hant-TW.json' },
      { name: '繁體中文（香港）', code: 'zh-Hant-HK', language: 'zh-Hant-HK', file: 'zh-Hant-HK.json' },
    ],
    defaultLocale: 'zh-Hant-TW',
    restructureDir: 'i18n',
    langDir: 'locales',
    strategy: 'no_prefix',
    vueI18n: './i18n.config.ts',
  },
})
```

完整可跑的範例（含 fallback 鏈設定）見 [`.playground/i18n/`](.playground/i18n)。

> [!WARNING]
> **已知限制：Layer 的基底字典目前不會被註冊。**
>
> `@nuxtjs/i18n` 的跨 layer 合併以 **locale code 為鍵**，且每個 layer 的 `file` / `files` 只在**該 layer 自己的 `langDir`** 內解析。本 Layer 宣告 `locales: []`，不貢獻任何 code，因此 `i18n/locales/{en,zh}.json` **永遠不會進入合併結果**；消費端若寫 `files: ['zh.json', ...]` 想疊加 Layer 的基底字典，該路徑會用**消費端的** `langDir` 解析而 ENOENT。
>
> 這是 Layer 端的缺陷，消費端無法繞過。**目前的因應方式是消費端自帶完整詞條**，不要依賴 Layer 的基底字典。修復需在 Layer 的 `nuxt.config.ts` 補回 `{ code: 'zh', file: 'zh.json' }` / `{ code: 'en', file: 'en.json' }`，已另案追蹤。

詳見 [i18n 語系系統 Wiki](.kn-project/wiki/platform/i18n-locales.md)。

---

## 🎨 主題系統

所有 Camelot 元件支援五種視覺風格，**預設為 `aqua`（Frosted Glass）**：

| 風格 | 說明 |
| :--- | :--- |
| `aqua` | 玻璃擬態（預設），hairline 邊框 |
| `material` | Material Design |
| `cupertino` | iOS 風格 |
| `scifi` | 科幻風格 |
| `tactile` | 實心表面與灰階軌道，按壓回彈的彈簧動態 |

風格為全站單一狀態，透過 `useCamelotTheme()` 切換並持久化於 `localStorage`（鍵 `cml-theme-mode`）。色彩主題（明暗、色系）另由 `useCustomColorScheme` / `useCamelotColorMode` 管理。

完整說明見 [主題系統 Wiki](.kn-project/wiki/platform/theme-system.md) 與 [色彩主題 Wiki](.kn-project/wiki/platform/color-scheme.md)。

---

## 🧩 Layer 提供的內容

### Nuxt 模組（`modules/`）

| 模組 | 說明 |
| :--- | :--- |
| `tappay` | 依 `runtimeConfig` 條件注入 TapPay SDK |
| `googleFont` | 自動注入 Noto Sans TC Google Fonts（預設啟用） |
| `buildHook` | 建置期 Hook |
| `echartModule` | ECharts 整合 |
| `nonPageCsp` | 把 `csp.directives` 提供給 `securityPlugin`，補在非頁面回應上 |

### Server（`server/`）

| 項目 | 說明 |
| :--- | :--- |
| `plugins/securityPlugin` | CSP 以外的安全 HTTP 標頭，並替非頁面回應補上 CSP |
| `api/version` | `GET /api/version` — 回傳應用程式版本號 |
| `api/health` | `GET /api/health` — 健康檢查 |

### Middleware（`app/middleware/`）

| 項目 | 說明 |
| :--- | :--- |
| `00.replacePath` | 移除路徑結尾斜線並重定向；由 `runtimeConfig.public.replaceEndSplash` 控制（預設 `true`） |

### Runtime Config

Layer 定義了 `tappay`、`googlePay`、`googleFont`、`securityPlugin` 以及 `public.{version,env,replaceEndSplash}` 的預設值，由消費端以 `nuxt.config.ts` 或 `NUXT_*` 環境變數覆寫。

完整環境變數表見 [環境變數 Wiki](.kn-project/wiki/environment.md)。

### CSP 與 nonce

CSP 由 Nuxt 內建的 `csp` 產生，Layer 只提供基底來源。消費端宣告同名指令時，來源會**追加**在基底之後：

```ts
export default defineNuxtConfig({
  csp: {
    directives: {
      'connect-src': ['https://api.example.com'],
      'form-action': ['https://pay.example.com'],
    },
  },
})
```

從 Nuxt 4 版升級時的對照：

| Nuxt 4 版 | 現在 |
| :--- | :--- |
| `runtimeConfig.securityPlugin.contentSecurityPolicy.connect: [...]` | `csp.directives['connect-src']: [...]`，其他鍵同理 |
| `securityPlugin.useNonce: false`、`NUXT_SECURITY_PLUGIN_USE_NONCE` | `csp.nonce: false`（改用雜湊放行行內 script） |
| `securityPlugin.enabled: false` 會連 CSP 一起關 | CSP 另以 `csp: false` 關閉 |
| `event.context.security.nonce` | `useCspNonce()`，伺服器與瀏覽器都能取得 |

- 指令在**建置時**固定，環境變數無法在執行期改變。
- 不要寫 `csp: true`，它會整份取代 Layer 的基底來源。
- nonce 只加在 Nuxt 輸出的 head 標籤（含 `useHead`）。寫在內文、`v-html` 或 `render:html` hook 的 `<script>` 會被瀏覽器擋下，需要時自行以 `useCspNonce()` 加上。
- `nuxt generate` 與有快取的路由改用雜湊放行，不送 nonce，也不含 `strict-dynamic`：外部 script 的網域必須列進 `script-src`。靜態頁面以前沒有 CSP，現在會寫進 `<meta>`。

### 部署在子路徑

Nuxt 5 在**建置時**固定 `app.baseURL`，啟動伺服器時才設 `NUXT_APP_BASE_URL` 不再有效：

```bash
NUXT_APP_BASE_URL=/prefix/ pnpm build
```

- 專案的 `nuxt.config.ts` 若已設 `app.baseURL`，環境變數會被忽略。
- 要沿用啟動時設定，請開啟 `experimental.runtimeBaseURL`。

---

## 📚 文件導覽

深度文件統一維護在 [`.kn-project/wiki/`](.kn-project/wiki)，本 README 僅作入口：

| 入口 | 內容 |
| :--- | :--- |
| [🏠 Wiki 首頁](.kn-project/wiki/index.md) | 架構圖、主題頁清單、模組總覽 |
| [🧩 元件清單矩陣](.kn-project/wiki/features/components.md) | 全部元件，每個一頁（Props / Emits / v-model / Slots / Exposed） |
| [🪝 Composable 清單矩陣](.kn-project/wiki/features/composables.md) | 全部 composables，每個一頁（簽章 / 回傳） |
| [⚙️ 環境變數](.kn-project/wiki/environment.md) | 全部 Runtime Config 與 `NUXT_*` 對照 |

> 主題頁（Calendar、OverlayScrollbar、FileDropzone、Timeline…）的完整清單由 [Wiki 首頁](.kn-project/wiki/index.md) 維護，此處不重複列出以免失同步。

---

## 🛠 開發

本 repo 以 `.playground/` 作為開發與展示環境，所有指令皆指向它。

```bash
pnpm dev
```

| 指令 | 說明 |
| :--- | :--- |
| `pnpm dev` | 啟動 `.playground` 開發伺服器 |
| `pnpm build` | 建置 `.playground` |
| `pnpm generate` | 靜態產生 `.playground` |
| `pnpm preview` | 預覽建置結果 |
| `pnpm lint` / `pnpm fix` | ESLint 檢查 / 自動修正 |

### Drop Code（生產環境移除開發用程式碼）

建置時可剔除 `console`、`debugger` 與標記為 `DEV:` 的程式碼（**不影響 `nuxt dev`**）。Client 端由 Oxc / Rolldown 的壓縮階段處理（`dropConsole` / `dropDebugger` / `dropLabels`），`server/` 內的 `console` 由 Nitro 的 `replace` 換成空函式；套件輸出的伺服器錯誤會保留。`DEV:` 標籤只在頁面程式碼有效，`server/` 內請改用 `import.meta.dev`。

```js
function example() {
  DEV: doAnExpensiveCheck() // 生產建置會移除此行
  return normalCodePath()
}
```

```bash
pnpm generate --drop-code=true
```

參考 [Oxc — Drop Labels](https://oxc.rs/docs/guide/usage/minifier/dead-code-elimination#drop-labels)。

---

## 📱 iOS 相容性

已針對 **iOS 17 及其 WebView** 做過以下處理：

- **背景遮罩穩定性**：iOS WebKit 對 `rgba(from ...)` 語法渲染不穩定，遮罩改用 `color-mix(in srgb, ...)` 並以標準 `rgba()` 兜底（`app/components/Camelot/BaseDialogV2.vue`；`BottomSheetV2` 內嵌於同一個 Dialog 基底，一併受惠）。
- **非安全上下文可用**：`useCamelotToast` 的識別碼以 `Math.random()` 產生，不依賴 `crypto.randomUUID()`，在 HTTP（非安全上下文）環境下同樣可用。
- **CSS 單位**：全域佈局使用 `dvh` 並具備 Fallback（`app/assets/css/tailwind.css`）。

---

## 🎨 Tailwind Reset

Layer 內建於 `app/assets/css/tailwind.css` 的核心 Reset：

```css
* {
  box-sizing: border-box;
  min-width: 0;
}

/* 現代文字排版支援 (iOS 17+) */
h1, h2, h3, h4 { text-wrap: balance; }
p { text-wrap: pretty; }
```
