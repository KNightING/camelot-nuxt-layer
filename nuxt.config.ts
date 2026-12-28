import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import {
  VueUseComponentsResolver,
} from 'unplugin-vue-components/resolvers'
import Icons from 'unplugin-icons/vite'
import IconsResolver from 'unplugin-icons/resolver'
import Components from 'unplugin-vue-components/vite'
import tailwindcss from '@tailwindcss/vite'

const osPlatform = process.platform
let isWindows = false
let isMac = false
let isLinux = false

if (osPlatform === 'darwin') {
  isMac = true
}
else if (osPlatform === 'win32') {
  isWindows = true
}
else if (osPlatform === 'linux') {
  isLinux = true
}

function getArgvBoolean(key: string, defaultValue = false): boolean {
  const index = process.argv.findIndex((value) => {
    return value.startsWith(key)
  })

  if (index >= 0) {
    const arg = process.argv[index]
    if (!arg) return defaultValue

    const [key, value] = arg.split('=')
    if (value === 'true' || value === '1') {
      return true
    }
    else {
      return false
    }
  }
  return defaultValue
}

const dropCode = getArgvBoolean('--drop-code')

// Oxc 移除 console 的行為屬於壓縮（Compress）階段
const rolldownOptions = {
  output: {
    minify: {
      compress: {
        dropConsole: dropCode,
        // Oxc 預設就會移除 debugger，通常不需額外設定
        dropDebugger: dropCode,

        dropLabels: dropCode
          ? ['DEV']
          : [],
      },
    },
  },
}

const CONSOLE_METHODS = ['log', 'info', 'debug', 'warn', 'error', 'trace', 'table', 'dir'] as const

/** `server/` 內的 console 換成空函式；套件的保留，否則正式環境看不到伺服器錯誤 */
const serverConsoleReplace = Object.fromEntries(CONSOLE_METHODS.map(method => [
  `console.${method}`,
  (id: string) => id.includes('/node_modules/') ? `console.${method}` : '(() => {})',
]))

const currentDir = dirname(fileURLToPath(import.meta.url))

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@vueuse/nuxt',
    '@pinia/nuxt',
    'pinia-plugin-persistedstate/nuxt',
    '@nuxtjs/i18n',
    'unplugin-icons/nuxt',
    '@nuxt/eslint',
  ],

  $meta: {
    name: 'camelot',
  },

  imports: {
    dirs: [
      // scan all modules within given directory
      join(currentDir, '/app/composables/**'),
      join(currentDir, '/app/stores/**'),
      join(currentDir, '/app/shared/**'),
      join(currentDir, '/app/**'),
    ],
  },

  devtools: { enabled: false },

  // 不要設定 baseURL：設定檔有值時，Nuxt 會忽略消費端的 NUXT_APP_BASE_URL
  app: {
    head: {
      meta: [
        {
          name: 'viewport',
          content: 'initial-scale=1, viewport-fit=cover',
        },
      ],
    },
  },

  css: [
    join(currentDir, '/app/assets/css/tailwind.css'),
  ],

  vue: {
    // Nuxt 5 預設關閉；tiptap 的 NodeViewWrapper 以 Options API 的 inject 取得拖曳處理，關閉後拖曳編輯器圖片時沒有預覽圖，也不會選取該圖
    optionsApi: true,
  },

  runtimeConfig: {
    tappay: {
      addScript: false,
    },
    googlePay: {
      addScript: false,
    },
    googleFont: {
      disabled: false,
    },

    securityPlugin: {
      enabled: true,
      // 建置時由 modules/nonPageCsp.ts 依下方 csp 產生，不需手動設定
      nonPageCsp: '',
      // 每項瀏覽器功能一個來源陣列：空陣列為全關，['self'] 為只開放本站；可自行增加其他功能名稱
      permissionsPolicy: {
        camera: [],
        microphone: [],
        geolocation: [],
      },
      // 空字串為不送。預設不用 same-origin：它會切斷 Google Pay 等跨站彈窗與本站的連結
      crossOriginOpenerPolicy: 'same-origin-allow-popups',
      // 空字串為不送
      crossOriginResourcePolicy: 'same-origin',
    },

    public: {
      version: '1.0.0',
      env: 'development',
      replaceEndSplash: true,
    },
  },

  compatibilityDate: '2025-04-09',

  nitro: {
    replace: dropCode ? serverConsoleReplace : {},
  },

  vite: {
    plugins: [
      tailwindcss(),
      Components({
        resolvers: [
          VueUseComponentsResolver(),
          IconsResolver(),
        ],
      }),
      Icons({ autoInstall: true }),
    ],

    build: {
      // 確保啟用 Oxc 壓縮
      minify: 'oxc',
    },

    // 只設在瀏覽器與 SSR 兩個建置；設在共用的 build 會連 Nitro 也套用，連帶刪掉它輸出伺服器錯誤的 console.error
    $client: { build: { rolldownOptions } },
    $server: { build: { rolldownOptions } },

    optimizeDeps: {
      exclude: isMac ? ['fsevents'] : [],
    },
  },

  typescript: {
    tsConfig: {
      compilerOptions: {
        // unplugin-icons 的模組只在 Nuxt 3、4 自動加入 ~icons/* 的型別
        types: ['unplugin-icons/types/vue'],
      },
    },
  },

  // 消費端宣告同名指令時，來源會追加在這份清單之後
  csp: {
    directives: {
      'default-src': ['\'self\''],
      'font-src': ['\'self\'', 'data:', 'https://fonts.gstatic.com/', 'http://fonts.gstatic.com/'],
      'frame-src': ['\'self\'', '\'unsafe-inline\''],
      'frame-ancestors': ['\'self\''],
      'media-src': ['\'self\''],
      'object-src': ['\'self\''],
      'manifest-src': ['\'self\''],
      'worker-src': ['\'self\'', '\'unsafe-inline\'', 'blob:'],
      // wasm-unsafe-eval 只在 script-src 有效，頁面與 worker 都由此放行；只允許編譯 WASM，不放行 JavaScript 的 eval
      // nonce 由 Nuxt 逐次請求加入
      'script-src': ['\'self\'', '\'unsafe-inline\'', '\'wasm-unsafe-eval\'', '\'strict-dynamic\''],
      'style-src': ['\'self\'', 'https://fonts.googleapis.com', '\'unsafe-inline\''],
      // Nuxt 預設會另外送這條；style-src 已含 unsafe-inline，不需重複
      'style-src-attr': false,
      'img-src': ['\'self\'', 'data:'],
      'connect-src': ['\'self\''],
      // form-action 與 base-uri 不會回落到 default-src，須明確設定
      'form-action': ['\'self\''],
      'base-uri': ['\'self\''],
    },
  },

  eslint: {
    config: {
      stylistic: true, // <---
    },
  },

  i18n: {
    // Layer 只提供語言層級基底字典（zh 為繁體），會被消費端 app 繼承。
    locales: [
    ],
    defaultLocale: undefined, // 由消費端 app 決定，通常為 zh 或 en
    restructureDir: 'i18n',
    langDir: 'locales',

    // lang路由 https://v8.i18n.nuxtjs.org/options/routing#strategy
    strategy: 'no_prefix',

    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      cookieCrossOrigin: true,
      cookieSecure: true,
      redirectOn: 'root', // recommended
    },
    vueI18n: './i18n.config.ts',
  },

})
