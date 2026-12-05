import {
  getCookie,
  useRuntimeConfig,
  useSession,
  type RequestEvent,
  type SessionConfig,
} from 'nuxt/server'
import { eq } from 'drizzle-orm'
import { SessionUser } from '../../shared/api/auth'
import { users } from '../db/schema'
import type { UserRole } from '../../shared/domain'
import { appContext } from './context'
import { getDb } from './db'
import { problems } from './problem'

/**
 * The user session lives in a sealed cookie. These helpers read and write the same cookie,
 * in the same shape (`{ user, loggedInAt }`), as nuxt-auth-utils, so its client composable
 * `useUserSession()` and its `/api/_auth/session` endpoint see the same user. They are
 * written against `nuxt/server` rather than the module's auto-imports so that handlers can
 * be unit-tested without a Nitro build.
 */

export const SESSION_COOKIE = 'nuxt-auth-session'

interface AuthSessionData extends Record<string, unknown> {
  user?: SessionUser
  loggedInAt?: string
}

function sessionConfig(event: RequestEvent): SessionConfig {
  const runtime = (useRuntimeConfig() as { session?: SessionConfig }).session ?? {}
  // As nuxt-auth-utils does: the cookie is sealed with a secret derived from NUXT_APP_SECRET.
  const { password: _ignored, ...fromRuntime } = runtime
  const config: SessionConfig = {
    name: SESSION_COOKIE,
    ...fromRuntime,
    cookie: { sameSite: 'lax', ...fromRuntime.cookie },
    ...appContext(event).sessionConfig,
  }
  if ((config.cookie?.secure as unknown) === 'false') {
    config.cookie = { ...config.cookie, secure: false }
  }
  return config
}

/** The signed-in user, or null. Never creates a session for an anonymous visitor. */
export async function getSessionUser(event: RequestEvent): Promise<SessionUser | null> {
  const config = sessionConfig(event)
  if (!getCookie(event, config.name ?? SESSION_COOKIE)) return null
  const session = await useSession<AuthSessionData>(event, config)
  const parsed = SessionUser.safeParse(session.data.user)
  if (!parsed.success) return null
  // A password change ends every session that began before it.
  const row = getDb(event)
    .select({ validAfter: users.sessionsValidAfter })
    .from(users)
    .where(eq(users.id, parsed.data.id))
    .get()
  if (!row) return null
  const loggedInAt = Date.parse(session.data.loggedInAt ?? '')
  if (row.validAfter && !(loggedInAt >= row.validAfter.getTime())) return null
  return parsed.data
}

/** Signs a user in: starts a fresh session (new id, so no fixation) holding the user. */
export async function startUserSession(event: RequestEvent, user: SessionUser): Promise<void> {
  const session = await useSession<AuthSessionData>(event, sessionConfig(event))
  await session.clear()
  await session.update({
    user: { id: user.id, username: user.username, role: user.role },
    loggedInAt: new Date().toISOString(),
  })
}

/** Signs out: expires the session cookie. */
export async function endUserSession(event: RequestEvent): Promise<void> {
  const config = sessionConfig(event)
  if (!getCookie(event, config.name ?? SESSION_COOKIE)) return
  const session = await useSession<AuthSessionData>(event, config)
  await session.clear()
}

/** The signed-in user; throws a 401 problem when nobody is signed in. */
export async function requireUser(event: RequestEvent): Promise<SessionUser> {
  const user = await getSessionUser(event)
  if (!user) throw problems.unauthenticated()
  return user
}

/**
 * For card filters with `owned`: the signed-in user whose collection it means. Asking for
 * owned (or not-owned) cards needs an account; without the filter nobody need be signed in.
 */
export async function collectionOwner(
  event: RequestEvent,
  owned: boolean | undefined,
): Promise<{ ownerId?: string }> {
  if (owned === undefined) return {}
  const user = await getSessionUser(event)
  if (!user) throw problems.unauthenticated('Sign in to filter by the cards you own.')
  return { ownerId: user.id }
}

const ROLE_RANK: Record<UserRole, number> = { user: 0, moderator: 1, admin: 2 }

/** The signed-in user, who must hold at least `role` (admin > moderator > user). */
export async function requireRole(event: RequestEvent, role: UserRole): Promise<SessionUser> {
  const user = await requireUser(event)
  if (ROLE_RANK[user.role] < ROLE_RANK[role]) throw problems.forbidden()
  return user
}
