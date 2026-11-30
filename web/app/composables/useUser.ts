/**
 * Current user (stub). Reads GET /api/v1/auth/me when it exists; any error or non-2xx
 * response simply means "signed out". Wire sign-in/out to the real auth flow later.
 */
export interface SessionUser {
  id: string
  name: string
}

export function useUser() {
  const user = useState<SessionUser | null>('session-user', () => null)
  const loggedIn = computed(() => user.value !== null)

  async function refresh(): Promise<void> {
    try {
      const data = await $fetch<{ user?: SessionUser | null } | SessionUser | null>(
        '/api/v1/auth/me',
      )
      user.value =
        data && 'user' in data ? (data.user ?? null) : ((data as SessionUser | null) ?? null)
    } catch {
      user.value = null
    }
  }

  async function signIn(): Promise<void> {
    await navigateTo('/sign-in')
  }

  async function signOut(): Promise<void> {
    await $fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined)
    user.value = null
  }

  return { user, loggedIn, refresh, signIn, signOut }
}
