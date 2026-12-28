import type { CookieRef, UseCookieOptions } from 'nuxt/app'

// 儲存格式由下方的編解碼固定，故不開放 serializer 與 $cookie；個別 cookie 仍可自訂 encode／decode
type ReadOnlyCookeOptions<T> = Omit<UseCookieOptions<T>, 'readonly' | 'serializer' | '$cookie'> & {
  readonly?: false | undefined
}

/** 讀取 cookie 值並還原型別；非 JSON 的內容視為純字串 */
const decodeCookieValue = (raw: string | null | undefined) => {
  if (!raw) return raw

  let decoded = raw
  try {
    decoded = decodeURIComponent(raw)
  }
  catch {
    // 其他程式寫入的值可能含不成對的 %，保留原文
  }

  // Nuxt 4 會把 undefined 寫成這個字串
  if (decoded === 'undefined') return undefined

  try {
    const parsed: unknown = JSON.parse(decoded)
    // 超出精度的長數字（如訂單編號）轉成 number 會失真，保留字串
    if (typeof parsed === 'number' && String(parsed) !== decoded) return decoded
    return parsed
  }
  catch {
    return decoded
  }
}

/** 字串本身就能解析成 JSON（如 "42"、"true"）時，讀回來會變成別的型別 */
const isAmbiguousString = (value: string) => {
  try {
    JSON.parse(value)
    return true
  }
  catch {
    return value === 'undefined'
  }
}

/** 物件存成 JSON、一般字串存原文，與 Nuxt 4 寫入的 cookie 相容 */
const encodeCookieValue = (value: unknown) => {
  const isPlainString = typeof value === 'string' && !isAmbiguousString(value)
  return encodeURIComponent(isPlainString ? value : JSON.stringify(value))
}

// Nuxt 5 的 useCookie 預設只存取純字串，不再自動轉換 JSON
const useJsonCookie = createUseCookie({
  decode: decodeCookieValue,
  encode: encodeCookieValue,
})

class CookieProxy<T> {
  private _cookie: CookieRef<T | undefined>

  constructor(key: string, opts?: ReadOnlyCookeOptions<T>) {
    this._cookie = useJsonCookie<T>(key, opts)
  }

  get cookie(): CookieRef<T | undefined> {
    return this._cookie
  }

  get value(): T | undefined {
    return this.cookie.value
  }

  set value(val: T) {
    this.cookie.value = val
  }

  public patch = (newValue: T) => {
    this.cookie.value = {
      ...this.cookie.value,
      ...newValue,
    }
  }

  public del = () => {
    this.cookie.value = undefined
  }
}

export const useCookieProxy = <T>(key: string, opts?: ReadOnlyCookeOptions<T>) =>
  new CookieProxy(key, opts)
