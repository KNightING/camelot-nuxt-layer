/**
 * 取得目前的路由資訊。
 *
 * 原本用來避開 useRoute() 未更新的問題，Nuxt 已修正（2025-06）。
 *
 * issue: https://github.com/nuxt/nuxt/issues/28804
 * issue: https://github.com/nuxt/nuxt/issues/21340
 *
 * @deprecated 改用 `useRoute()`
 */
export const useCurrentRoute = () => useRouter().currentRoute.value
