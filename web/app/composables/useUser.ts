/**
 * The signed-in user, from GET /api/v1/auth/me. Held in `useState`, so the value fetched
 * during server rendering (with the request's session cookie) is what the client hydrates
 * with: SSR and the client always agree on whether someone is signed in.
 */
import type { SessionUser } from '#shared/api/auth'
import type { PublicProfile } from '#shared/api/users'

export type { SessionUser }

/** Profile bits the header shows next to the username; loaded lazily on the client. */
export interface UserProfileSummary {
  displayName: string | null
  avatar: string | null
}

export function useUser() {
  const user = useState<SessionUser | null>('session-user', () => null)
  const loaded = useState<boolean>('session-user-loaded', () => false)
  const profile = useState<UserProfileSummary | null>('session-user-profile', () => null)
  const loggedIn = computed(() => user.value !== null)
  // On the server, forward the incoming request's cookies to our own API.
  const fetcher = import.meta.server ? useRequestFetch() : $fetch

  async function refresh(): Promise<SessionUser | null> {
    try {
      const data = await fetcher<{ user: SessionUser | null }>('/api/v1/auth/me')
      user.value = data?.user ?? null
    } catch {
      user.value = null
    }
    loaded.value = true
    if (!user.value) profile.value = null
    return user.value
  }

  /** Loads the user once per app (server render or first client navigation). */
  async function ensure(): Promise<SessionUser | null> {
    if (!loaded.value) await refresh()
    return user.value
  }

  /** Display name and avatar for the header menu; failures leave the initials fallback. */
  async function loadProfile(): Promise<void> {
    if (!user.value) return
    try {
      const data = await fetcher<PublicProfile>(
        `/api/v1/users/${encodeURIComponent(user.value.username)}`,
      )
      profile.value = { displayName: data.displayName, avatar: data.avatar }
    } catch {
      profile.value = { displayName: null, avatar: null }
    }
  }

  function setUser(next: SessionUser | null) {
    user.value = next
    loaded.value = true
    profile.value = null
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

  return { user, profile, loggedIn, loaded, refresh, ensure, loadProfile, setUser, signIn, signOut }
}
