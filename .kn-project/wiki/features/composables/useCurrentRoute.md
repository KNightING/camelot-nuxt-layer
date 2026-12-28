# useCurrentRoute

## Summary

`useCurrentRoute()` 回傳 router 目前路由的當下值。已淘汰，請改用 Nuxt 的 `useRoute()`；原本要避開的更新問題已由 Nuxt 修正。回傳的是一次性的路由物件，不是 ref，之後的導覽不會反映到已取得的值。

## 運作方式

1. 呼叫 useRouter 取得 router。
2. 讀取 currentRoute 的值並直接回傳。
3. 需要最新路由時要重新呼叫；要在模板或 computed 中追蹤變化，請在 computed 內呼叫。

來源：1. [useCurrentRoute.ts](../../../../app/composables/useCurrentRoute.ts)

## 用法

```ts
const path = computed(() => useCurrentRoute().path)
```

## 簽章

```ts
useCurrentRoute(): RouteLocationNormalizedLoaded
```

## 回傳

| 名稱 | 型別 | 說明 |
| --- | --- | --- |
| （回傳值） | `RouteLocationNormalizedLoaded` | 呼叫當下的路由資訊 |

---
[⚙️ Env](../../environment.md) | [🏠 Wiki](../../index.md)
