import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const readSource = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')

const styles = readSource('app/assets/css/tailwind.css')

/** 字型模組實際向 Google Fonts 要求的字型名稱 */
const loadedFamily = () => {
  const family = readSource('modules/googleFont.ts').match(/css2\?family=([^:&']+)/)?.[1]
  return family?.replaceAll('+', ' ')
}

/** 全站規則（body, html）宣告的字型順序 */
const globalFamilies = () => {
  const declaration = styles.match(/body,\s*html\s*\{[^}]*?font-family:([^;]+);/)?.[1] ?? ''
  return declaration.replace('!important', '').split(',').map(family => family.trim())
}

describe('Google 字型', () => {
  it('全站規則優先使用載入的字型', () => {
    expect(loadedFamily()).toBe('Noto Sans TC')
    expect(globalFamilies()[0]).toBe(`"${loadedFamily()}"`)
  })

  it('字型沒載入時可退回裝置字型', () => {
    expect(globalFamilies()).toContain('sans-serif')
  })

  it('sans-serif 是關鍵字，加引號會被當成字型名稱', () => {
    expect(styles).not.toMatch(/["']sans-serif["']/)
  })
})
