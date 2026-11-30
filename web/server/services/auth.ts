import { and, eq } from 'drizzle-orm'
import type { SessionUser } from '../../shared/api/auth'
import type { Db } from '../db/client'
import { authIdentities, users } from '../db/schema'
import { problems } from '../utils/problem'

/** Identity provider name for username + password accounts. OAuth/OIDC providers add more. */
export const PASSWORD_PROVIDER = 'password'

/** Password identities are keyed by the lower-cased username. */
export const passwordSubject = (username: string) => username.toLowerCase()

export function hashPassword(password: string): Promise<string> {
  return Bun.password.hash(password, { algorithm: 'argon2id' })
}

// Verified against when the username is unknown, so a miss takes as long as a wrong password.
let dummyHash: Promise<string> | undefined
const getDummyHash = () => (dummyHash ??= hashPassword('not-a-real-password-for-timing'))

/** Creates a user with a password identity. Throws a 409 problem if the username is taken. */
export async function registerWithPassword(
  db: Db,
  input: { username: string; password: string },
): Promise<SessionUser> {
  const passwordHash = await hashPassword(input.password)
  const subject = passwordSubject(input.username)
  try {
    return db.transaction((tx) => {
      const taken = tx
        .select({ id: authIdentities.id })
        .from(authIdentities)
        .where(
          and(
            eq(authIdentities.provider, PASSWORD_PROVIDER),
            eq(authIdentities.providerUserId, subject),
          ),
        )
        .get()
      if (taken) throw problems.usernameTaken()
      const [user] = tx
        .insert(users)
        .values({ username: input.username })
        .returning({ id: users.id, username: users.username, role: users.role })
        .all()
      if (!user) throw new Error('Inserting the user returned no row')
      tx.insert(authIdentities)
        .values({
          userId: user.id,
          provider: PASSWORD_PROVIDER,
          providerUserId: subject,
          passwordHash,
        })
        .run()
      return user
    })
  } catch (error) {
    // The case-insensitive unique index on users.username catches a race between two sign-ups.
    if (error instanceof Error && /UNIQUE constraint failed/i.test(error.message)) {
      throw problems.usernameTaken()
    }
    throw error
  }
}

/**
 * Checks a username and password. Returns the user, or null for any failure, without
 * revealing whether the username exists.
 */
export async function verifyPasswordLogin(
  db: Db,
  input: { username: string; password: string },
): Promise<SessionUser | null> {
  const row = db
    .select({
      identityId: authIdentities.id,
      passwordHash: authIdentities.passwordHash,
      id: users.id,
      username: users.username,
      role: users.role,
    })
    .from(authIdentities)
    .innerJoin(users, eq(users.id, authIdentities.userId))
    .where(
      and(
        eq(authIdentities.provider, PASSWORD_PROVIDER),
        eq(authIdentities.providerUserId, passwordSubject(input.username)),
      ),
    )
    .get()

  const hash = row?.passwordHash ?? (await getDummyHash())
  const valid = await Bun.password.verify(input.password, hash).catch(() => false)
  if (!row?.passwordHash || !valid) return null

  db.update(authIdentities)
    .set({ lastUsedAt: new Date() })
    .where(eq(authIdentities.id, row.identityId))
    .run()
  return { id: row.id, username: row.username, role: row.role }
}
