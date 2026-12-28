# 環境變數

## Summary

Camelot Nuxt Layer 的設定全部走 Nuxt runtimeConfig：Layer 的 Nuxt 設定只定義預設值與結構，實際值由消費端的 Nuxt 設定或 `NUXT_` 開頭的環境變數覆寫。本 repo 沒有 `.env.example`，也不分 flavor。支付 SDK 與 Google 字型由 Nuxt 模組在建置期讀取，只能在消費端的 Nuxt 設定裡改；CSP 也在建置期固定；安全性插件與公開設定在執行期讀取，可用環境變數覆寫。缺值時一律套用下表的預設值，不會啟動失敗。

## 變數

### 支付與字型

這三個值由 Layer 的 Nuxt 模組在建置期讀取設定檔裡的值，執行期環境變數改不到，請寫在消費端 Nuxt 設定的 runtimeConfig。

| 變數 | 用途 | 缺省影響 | 範例 |
|---|---|---|---|
| `tappay.addScript` | 在 head 注入 TapPay SDK 5.17.0 的 script | 預設 `false`：不載入 TapPay，信用卡支付無法使用 | `true` |
| `googlePay.addScript` | 在 head 注入 Google Pay JS SDK 的 script | 預設 `false`：Google Pay 無法使用 | `true` |
| `googleFont.disabled` | 停用 Noto Sans TC 的 Google 字型 preconnect 與樣式表 | 預設 `false`：會載入 Google 字型，全站文字以它優先；設為 `true` 時不連 Google，退回裝置字型 | `true` |

來源：1. [nuxt.config.ts](../../nuxt.config.ts)　2. [tappay.ts](../../modules/tappay.ts)　3. [googleFont.ts](../../modules/googleFont.ts)

### 安全性插件

| 變數 | 用途 | 缺省影響 | 範例 |
|---|---|---|---|
| `NUXT_SECURITY_PLUGIN_ENABLED` | 啟用伺服器端安全性插件，設定 CSP 以外的安全 HTTP 標頭，並替非頁面回應補上 CSP | 預設 `true`；設為 `false` 時不送這些標頭，建議只在開發或 playground 關閉。頁面的 CSP 不受影響，另以 csp 設定關閉 | `false` |

來源：1. [nuxt.config.ts](../../nuxt.config.ts)　2. [securityPlugin.ts](../../server/plugins/securityPlugin.ts)

### 安全標頭

`securityPlugin` 底下的三個設定控制 CSP 以外的安全標頭，由消費端覆寫。

| 設定鍵 | 對應標頭 | 預設值 | 消費端怎麼調整 |
|---|---|---|---|
| `permissionsPolicy` | Permissions-Policy | 相機、麥克風、定位全關 | 每項瀏覽器功能一個來源陣列；空陣列為全關，可增加其他功能名稱 |
| `crossOriginOpenerPolicy` | Cross-Origin-Opener-Policy | `same-origin-allow-popups` | 填其他值覆寫；空字串為不送 |
| `crossOriginResourcePolicy` | Cross-Origin-Resource-Policy | `same-origin` | 填其他值覆寫；空字串為不送 |

`permissionsPolicy` 的來源填 `self`（本站）、`*`（全部）或網址。只開放本站使用相機的寫法：

```ts
runtimeConfig: {
  securityPlugin: {
    permissionsPolicy: { camera: ['self'] },
  },
}
```

`crossOriginOpenerPolicy` 設為 `same-origin` 會切斷 Google Pay 等跨站彈窗。本站若是被外站以彈窗開啟，預設值也會切斷兩邊的連結，需改為空字串。

插件啟用時一律移除 X-Powered-By 標頭；錯誤回應不快取，並以 X-Frame-Options 禁止內嵌。

來源：1. [nuxt.config.ts](../../nuxt.config.ts)　2. [securityPlugin.ts](../../server/plugins/securityPlugin.ts)

### 內容安全政策

CSP 由 Nuxt 內建的 `csp` 產生，建置時固定，不能用環境變數在執行期更改。Layer 提供基底來源，消費端宣告同名指令時會追加在後面。

```ts
csp: {
  directives: {
    'connect-src': ['https://api.example.com'],
  },
}
```

| 指令 | 基底來源 |
|---|---|
| default-src | self |
| base-uri | self |
| connect-src | self |
| font-src | self、data、fonts.gstatic.com 的 http 與 https |
| form-action | self |
| frame-src | self、unsafe-inline |
| frame-ancestors | self |
| img-src | self、data |
| manifest-src | self |
| media-src | self |
| object-src | self |
| script-src | self、unsafe-inline、wasm-unsafe-eval、strict-dynamic，另由 Nuxt 加上每個請求不同的 nonce |
| style-src | self、fonts.googleapis.com、unsafe-inline |
| worker-src | self、unsafe-inline、blob |

`csp: false` 關閉 CSP。`csp: true` 會丟掉整份基底來源，不要使用。

nonce 只加在 Nuxt 輸出的 head 標籤，內文插入的 script 會被擋；程式以 `useCspNonce()` 取得同一個值。

靜態產生與有快取的頁面改用雜湊放行，外部 script 的網域必須列進 script-src。

API、靜態檔與 worker 腳本由安全性插件補上同一份指令，不含 nonce。

表單要送往外站（例如金流付款頁）時，把該網域加進 form-action，否則瀏覽器會擋下。

wasm-unsafe-eval 只在 script-src 有效，頁面與 worker 執行 WASM 都由它放行；JavaScript 的 eval 仍被擋。

來源：1. [nuxt.config.ts](../../nuxt.config.ts)　2. [nonPageCsp.ts](../../modules/nonPageCsp.ts)　3. [securityPlugin.ts](../../server/plugins/securityPlugin.ts)

### 公開設定

| 變數 | 用途 | 缺省影響 | 範例 |
|---|---|---|---|
| `NUXT_PUBLIC_VERSION` | 應用程式版本號，由版本 API 回傳 | 預設 `1.0.0` | `4.3.1.12` |
| `NUXT_PUBLIC_ENV` | 環境識別字串；Layer 內沒有程式讀取，供消費端使用 | 預設 `development` | `production` |
| `NUXT_PUBLIC_REPLACE_END_SPLASH` | 全域 middleware 移除路徑末尾的斜線，根路徑除外 | 預設 `true`；設為 `false` 時不正規化，同一頁可能有兩個網址 | `true` |

設定鍵名是 `replaceEndSplash`，所以環境變數是 SPLASH 而不是 SLASH。

來源：1. [nuxt.config.ts](../../nuxt.config.ts)　2. [index.get.ts](../../server/api/version/index.get.ts)　3. [$00.replacePath.ts](../../app/middleware/$00.replacePath.ts)

## 來源與載入順序

1. Layer 的 Nuxt 設定提供預設值。
2. 消費端的 Nuxt 設定覆寫 Layer 預設值。
3. 執行期的 `NUXT_` 環境變數覆寫前兩者；建置期讀取的支付、字型與 CSP 設定不受影響。

`NUXT_APP_BASE_URL` 例外：只在建置時有效，且專案或 Layer 的 Nuxt 設定都不能指定 `app.baseURL`，否則會被忽略。Layer 因此不設這個值。要在啟動時決定，消費端須開啟 `experimental.runtimeBaseURL`。

來源：1. [nuxt.config.ts](../../nuxt.config.ts)

## 環境差異

無：本 repo 不分 flavor，各環境的值由消費端決定。

---
[🏠 Wiki](index.md)
