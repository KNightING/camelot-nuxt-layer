# useCookieProxy

## Summary

`useCookieProxy(key, opts)` 以類別包裝 Nuxt 的 cookie ref，提供讀寫 value、以物件展開部分更新的 patch，以及刪除的 del。值以 JSON 格式存取，保留物件、數字與布林的型別，也讀得回 Nuxt 4 寫入的 cookie。

## 運作方式

1. 建構時以鍵名與選項建立 cookie ref；編碼規則由本函式提供，不用 Nuxt 5 預設的純字串。
2. 讀寫 value 直接對應 cookie ref 的值。
3. patch 把目前值與新值展開合併後寫回，只覆寫傳入的欄位，適用物件型別的 cookie。
4. del 把值設為 `undefined`，由 Nuxt 刪除該 cookie。

| 寫入的值 | 存放內容 | 讀回 |
| --- | --- | --- |
| 物件、陣列、數字、布林 | JSON | 原型別 |
| 一般字串 | 原文 | 字串 |
| 看起來像 JSON 的字串，例如 42 | 加引號的 JSON 字串 | 字串 |
| 超出精度的長數字（外部寫入） | 不變 | 字串 |

來源：1. [useCookieProxy.ts](../../../../app/composables/useCookieProxy.ts)

## 用法

```ts
const session = useCookieProxy<{ token: string; name: string }>('session')
session.value = { token: 'abc', name: 'Amy' }
session.patch({ name: 'Bob' })
session.del()
```

## 簽章

```ts
useCookieProxy<T>(key: string, opts?: ReadOnlyCookeOptions<T>): CookieProxy<T>

type ReadOnlyCookeOptions<T> = Omit<UseCookieOptions<T>, 'readonly' | 'serializer' | '$cookie'> & {
  readonly?: false | undefined
}
```

`CookieProxy` 類別與選項型別都沒有匯出，只能透過本函式取得實例。

## 參數

| 參數 | 型別 | 預設 | 說明 |
| --- | --- | --- | --- |
| `key` | `string` | — | cookie 名稱 |
| `opts` | `ReadOnlyCookeOptions<T>` | `undefined` | cookie 選項；readonly 只能是 `false` 或不設定，不接受 serializer 與 $cookie，需要時可自訂 encode 與 decode |

## 回傳

| 成員 | 型別 | 說明 |
| --- | --- | --- |
| `cookie` | `CookieRef<T \| undefined>` | 底層的 cookie ref |
| `value` | `T \| undefined` | 取得或設定 cookie 值 |
| `patch` | `(newValue: T) => void` | 展開合併後寫回 |
| `del` | `() => void` | 刪除 cookie |

---
[⚙️ Env](../../environment.md) | [🏠 Wiki](../../index.md)
