import { beforeAll, describe, expect, it, vi } from 'vitest'

type LayerConfig = {
  app?: { baseURL?: string }
  vue?: { optionsApi?: boolean }
}

let config: LayerConfig

beforeAll(async () => {
  vi.stubGlobal('defineNuxtConfig', (value: LayerConfig) => value)
  const module = await import('../nuxt.config')
  // defineNuxtConfig 在此為替身，原樣回傳設定物件
  config = module.default as LayerConfig
})

describe('layer 設定不可破壞消費端', () => {
  it('不指定 app.baseURL，否則消費端的 NUXT_APP_BASE_URL 會被忽略', () => {
    expect(config.app).not.toHaveProperty('baseURL')
  })

  it('開啟 Options API，否則拖曳編輯器圖片時沒有預覽圖', () => {
    expect(config.vue?.optionsApi).toBe(true)
  })
})
