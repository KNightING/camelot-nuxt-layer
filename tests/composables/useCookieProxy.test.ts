import { afterEach, describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { useCookieProxy } from '../../app/composables/useCookieProxy'
import { cookieJar } from '../nuxt-stubs'

/** Nuxt 4 `useCookie` 寫入 cookie 的格式 */
const encodeLikeNuxt4 = (value: unknown) =>
  encodeURIComponent(typeof value === 'string' ? value : JSON.stringify(value))

/** 經 useCookieProxy 寫入後，以新的實例讀回 */
const roundTrip = <T>(value: T) => {
  useCookieProxy<T>('key').value = value
  return useCookieProxy<T>('key').value
}

describe('useCookieProxy', () => {
  afterEach(() => cookieJar.clear())

  it.each([
    ['物件', {
      id: 1,
      name: '王小明',
    }],
    ['陣列', [1, 'a', null]],
    ['數字', 42],
    ['布林', false],
    ['純字串', 'hello 世界; a=b'],
  ])('讀得回 Nuxt 4 寫入的%s，重新寫入後不變', (_label, value) => {
    cookieJar.set('key', encodeLikeNuxt4(value))
    expect(useCookieProxy('key').value).toEqual(value)
    expect(roundTrip(value)).toEqual(value)
  })

  it.each(['42', 'true', 'null', '{"a":1}', 'undefined', ''])('字串 %j 寫入後讀回仍是字串', (value) => {
    expect(roundTrip(value)).toBe(value)
  })

  it('Nuxt 4 寫入的長數字字串不失真', () => {
    cookieJar.set('key', '12345678901234567890')
    expect(useCookieProxy('key').value).toBe('12345678901234567890')
  })

  it('內容不是合法的 URI 編碼時回傳原文', () => {
    cookieJar.set('key', '100%')
    expect(useCookieProxy('key').value).toBe('100%')
  })

  it('任何可存成 JSON 的值，寫入後讀回都相同', () => {
    fc.assert(fc.property(
      fc.jsonValue().filter(value => value !== null),
      (value) => {
        // JSON 沒有 -0，以序列化後的值為準
        const expected: unknown = JSON.parse(JSON.stringify(value))
        expect(roundTrip(value)).toEqual(expected)
      },
    ))
  })

  it('個別 cookie 可自訂編解碼', () => {
    const proxy = useCookieProxy<string>('key', {
      decode: raw => `<${raw}>`,
      encode: value => value.toUpperCase(),
    })
    proxy.value = 'abc'
    expect(cookieJar.get('key')).toBe('ABC')
    expect(proxy.value).toBe('<ABC>')
  })

  it('patch 合併欄位，del 清除', () => {
    const proxy = useCookieProxy<{ a?: number, b?: number }>('key')
    proxy.value = { a: 1 }
    proxy.patch({ b: 2 })
    expect(proxy.value).toEqual({
      a: 1,
      b: 2,
    })
    proxy.del()
    expect(proxy.value).toBeUndefined()
    expect(cookieJar.has('key')).toBe(false)
  })
})
