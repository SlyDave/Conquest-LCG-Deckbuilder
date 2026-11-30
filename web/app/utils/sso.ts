/**
 * Single sign-on providers ("Sign in with …"). SSO is planned but not built yet, so the list
 * is empty and the buttons stay hidden. Add an entry (and its server route) to switch one on.
 */
export interface SsoProvider {
  id: string
  label: string
  icon: string
  /** Server route that starts the OAuth flow, e.g. /api/v1/auth/oauth/discord. */
  href: string
}

export const SSO_PROVIDERS: readonly SsoProvider[] = []
