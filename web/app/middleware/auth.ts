/**
 * Pages that need an account: `definePageMeta({ middleware: 'auth' })`. Signed-out visitors
 * go to /sign-in with a `redirect` back to where they were heading.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const { loggedIn, ensure } = useUser()
  await ensure()
  if (loggedIn.value) return
  return navigateTo({ path: '/sign-in', query: { redirect: safeRedirect(to.fullPath) } })
})
