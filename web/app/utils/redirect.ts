/**
 * Post-sign-in redirects. Only same-site paths are allowed, so `?redirect=` can never send
 * someone to another origin (open-redirect protection).
 */
const FALLBACK = '/'

/** Paths that make no sense to return to after signing in. */
const AUTH_PATHS = ['/sign-in', '/register']

/**
 * Returns `value` when it is a safe same-site path (`/decks?x=1#y`), otherwise `fallback`.
 * Rejects absolute URLs, protocol-relative URLs (`//evil.com`), backslash tricks
 * (`/\evil.com`), control characters and the sign-in pages themselves.
 */
export function safeRedirect(value: unknown, fallback = FALLBACK): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return fallback
  const path = raw.trim()
  if (!path.startsWith('/') || path.length > 2048) return fallback
  // `//host` and `/\host` are treated as protocol-relative by browsers.
  if (path.startsWith('//') || path.startsWith('/\\')) return fallback
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(path)) return fallback
  let url: URL
  try {
    url = new URL(path, 'https://same-site.invalid')
  } catch {
    return fallback
  }
  if (url.origin !== 'https://same-site.invalid') return fallback
  if (AUTH_PATHS.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) {
    return fallback
  }
  return `${url.pathname}${url.search}${url.hash}`
}
