import { and, count, desc, eq, sql, type SQL } from 'drizzle-orm'
import type { SessionUser } from '../../shared/api/auth'
import type { PublicProfile } from '../../shared/api/users'
import type { Faction } from '../../shared/domain'
import type { Db } from '../db/client'
import { cards, decks, users } from '../db/schema'
import { deckSummaries } from './deck-store'

/** Finds a user by username, ignoring case (usernames are unique regardless of case). */
export function findUserByUsername(db: Db, username: string) {
  return db
    .select()
    .from(users)
    .where(sql`lower(${users.username}) = lower(${username})`)
    .get()
}

type UserRow = typeof users.$inferSelect

/** Profile statistics over published decks, or over every deck when `includePrivate`. */
function profileStats(db: Db, userId: string, includePrivate: boolean): PublicProfile['stats'] {
  const scope: SQL[] = [eq(decks.ownerId, userId)]
  if (!includePrivate) scope.push(eq(decks.visibility, 'published'))
  const where = and(...scope)
  const factions = db
    .select({ faction: cards.faction, count: count() })
    .from(decks)
    .innerJoin(cards, eq(cards.id, decks.warlordId))
    .where(where)
    .groupBy(cards.faction)
    .orderBy(desc(count()), cards.faction)
    .all() as { faction: Faction; count: number }[]
  const topWarlords = db
    .select({ slug: cards.slug, name: cards.name, count: count() })
    .from(decks)
    .innerJoin(cards, eq(cards.id, decks.warlordId))
    .where(where)
    .groupBy(cards.id)
    .orderBy(desc(count()), cards.name)
    .limit(3)
    .all()
  const latest = db
    .select({ id: decks.id })
    .from(decks)
    .where(and(eq(decks.ownerId, userId), eq(decks.visibility, 'published')))
    .orderBy(desc(decks.publishedAt))
    .limit(1)
    .get()
  return {
    factions,
    topWarlords,
    latestDeck: latest ? (deckSummaries(db, [latest.id])[0] ?? null) : null,
  }
}

export function toProfile(db: Db, user: UserRow, viewer: SessionUser | null): PublicProfile {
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
    stats: profileStats(db, user.id, viewer?.id === user.id),
  }
}

export function getPublicProfile(
  db: Db,
  username: string,
  viewer: SessionUser | null = null,
): PublicProfile | null {
  const user = findUserByUsername(db, username)
  return user ? toProfile(db, user, viewer) : null
}

export function updateProfile(
  db: Db,
  user: SessionUser,
  changes: { displayName?: string | null; bio?: string | null },
): PublicProfile {
  const set: Partial<typeof users.$inferInsert> = {}
  if (changes.displayName !== undefined) set.displayName = changes.displayName
  if (changes.bio !== undefined) set.bio = changes.bio
  const row =
    Object.keys(set).length > 0
      ? db.update(users).set(set).where(eq(users.id, user.id)).returning().get()
      : db.select().from(users).where(eq(users.id, user.id)).get()
  return toProfile(db, row!, user)
}
