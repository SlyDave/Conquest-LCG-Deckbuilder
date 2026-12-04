/**
 * The signed-in user, from GET /api/v1/auth/me. Held in `useState`, so the value fetched
 * during server rendering (with the request's session cookie) is what the client hydrates
 * with: SSR and the client always agree on whether someone is signed in.
 */
import type { AuthUser } from '#shared/api/auth'

export type { AuthUser }

export function useUser() {
  const user = useState<AuthUser | null>('session-user', () => null)
  const loaded = useState<boolean>('session-user-loaded', () => false)
  const loggedIn = computed(() => user.value !== null)
  // On the server, forward the incoming request's cookies to our own API.
  const fetcher = import.meta.server ? useRequestFetch() : $fetch

  async function refresh(): Promise<AuthUser | null> {
    try {
      const data = await fetcher<{ user: AuthUser | null }>('/api/v1/auth/me')
      user.value = data?.user ?? null
    } catch {
      user.value = null
    }
    loaded.value = true
    return user.value
  }

  /** Loads the user once per app (server render or first client navigation). */
  async function ensure(): Promise<AuthUser | null> {
    if (!loaded.value) await refresh()
    return user.value
  }

  function setUser(next: AuthUser | null) {
    user.value = next
    loaded.value = true
  }

  /** Updates the header's copy of the profile after the account page changes it. */
  function setProfile(changes: Partial<Pick<AuthUser, 'displayName' | 'avatar'>>) {
    if (user.value) user.value = { ...user.value, ...changes }
  }

  async function signIn(redirect?: string): Promise<void> {
    const route = useRouter().currentRoute.value
    const target = safeRedirect(redirect ?? route.fullPath)
    await navigateTo({ path: '/sign-in', query: target === '/' ? {} : { redirect: target } })
  }

  async function signOut(): Promise<void> {
    await $fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined)
    setUser(null)
    // Leave pages that need an account; elsewhere, stay put.
    const route = useRouter().currentRoute.value
    const middleware = ([] as unknown[]).concat(route.meta.middleware ?? [])
    if (middleware.includes('auth')) await navigateTo('/')
  }

  return { user, loggedIn, loaded, refresh, ensure, setUser, setProfile, signIn, signOut }
}
