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

  app: {
    baseURL: '/',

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
      useNonce: true,
      contentSecurityPolicy: {
        connect: [],
        font: [],
        frame: [],
        img: [],
        manifest: [],
        media: [],
        object: [],
        script: [],
        style: [],
        worker: [],
        frameAncestors: [],
        formAction: [],
        baseUri: [],
      },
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
    esbuild: {
      options: {
        drop: dropCode
          ? ['console']
          : [],
      },
    },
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
      // 1. 確保啟用 Oxc 壓縮
      minify: 'oxc',

      // 2. Oxc / Rolldown 的具體配置
      rolldownOptions: {
        // 【移轉 drop: ['console']】
        // Oxc 的移除 console 行為屬於 "壓縮 (Compress)" 階段
        output: {
          minify: {
            compress: {
              // 對應 esbuild 的 drop: ['console']
              dropConsole: dropCode,
              // Oxc 預設就會移除 debugger，通常不需額外設定
              dropDebugger: dropCode,

              dropLabels: dropCode
                ? ['DEV']
                : [],
            },
          },
        },
      },
    },

    optimizeDeps: {
      exclude: isMac ? ['fsevents'] : [],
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
