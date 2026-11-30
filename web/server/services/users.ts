import { and, count, eq, sql } from 'drizzle-orm'
import type { PublicProfile } from '../../shared/api/users'
import type { Db } from '../db/client'
import { decks, users } from '../db/schema'

/** Finds a user by username, ignoring case (usernames are unique regardless of case). */
export function findUserByUsername(db: Db, username: string) {
  return db
    .select()
    .from(users)
    .where(sql`lower(${users.username}) = lower(${username})`)
    .get()
}

export function getPublicProfile(db: Db, username: string): PublicProfile | null {
  const user = findUserByUsername(db, username)
  if (!user) return null
  const published = db
    .select({ n: count() })
    .from(decks)
    .where(and(eq(decks.ownerId, user.id), eq(decks.visibility, 'published')))
    .get()
  return {
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar,
    bio: user.bio,
    createdAt: user.createdAt.toISOString(),
    publishedDeckCount: published?.n ?? 0,
  }
}
