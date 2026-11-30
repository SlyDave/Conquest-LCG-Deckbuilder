import { and, count, desc, eq, inArray, isNull, sql, type SQL } from 'drizzle-orm'
import type { SessionUser } from '../../shared/api/auth'
import type { Comment } from '../../shared/api/community'
import type { Db } from '../db/client'
import { cardRatings, cardViewCounts, cards, comments, decks, users } from '../db/schema'
import { problems } from '../utils/problem'
import { cardSummariesInOrder } from './cards'
import { canView, type DeckRow } from './deck-store'

type CommentRow = typeof comments.$inferSelect

export interface CommentTargetRef {
  kind: 'card' | 'deck'
  id: string
}

/** Comment rows → API comments; deleted ones keep their place but lose author and body. */
function toComments(db: Db, rows: readonly CommentRow[]): Comment[] {
  if (rows.length === 0) return []
  const authorIds = [...new Set(rows.map((r) => r.authorId))]
  const authors = new Map(
    db
      .select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
      })
      .from(users)
      .where(inArray(users.id, authorIds))
      .all()
      .map((u) => [u.id, u]),
  )
  const cardIds = rows.filter((r) => r.targetType === 'card').map((r) => r.targetId)
  const deckIds = rows.filter((r) => r.targetType === 'deck').map((r) => r.targetId)
  const cardTargets = new Map(
    cardIds.length === 0
      ? []
      : db
          .select({ id: cards.id, key: cards.slug, name: cards.name })
          .from(cards)
          .where(inArray(cards.id, cardIds))
          .all()
          .map((c) => [c.id, c]),
  )
  const deckTargets = new Map(
    deckIds.length === 0
      ? []
      : db
          .select({ id: decks.id, key: decks.publicKey, name: decks.name })
          .from(decks)
          .where(inArray(decks.id, deckIds))
          .all()
          .map((d) => [d.id, d]),
  )
  return rows.map((row) => {
    const target = (row.targetType === 'card' ? cardTargets : deckTargets).get(row.targetId)
    const author = authors.get(row.authorId)
    const deleted = row.deletedAt !== null
    return {
      id: row.id,
      target: { kind: row.targetType, key: target?.key ?? '', name: target?.name ?? '' },
      author:
        deleted || !author
          ? null
          : { username: author.username, displayName: author.displayName, avatar: author.avatar },
      body: deleted ? null : row.body,
      createdAt: row.createdAt.toISOString(),
      editedAt: row.editedAt?.toISOString() ?? null,
      deleted,
    }
  })
}

export function listComments(
  db: Db,
  target: CommentTargetRef,
  page: { page: number; pageSize: number },
) {
  const where = and(eq(comments.targetType, target.kind), eq(comments.targetId, target.id))
  const total = db.select({ n: count() }).from(comments).where(where).get()?.n ?? 0
  const rows = db
    .select()
    .from(comments)
    .where(where)
    .orderBy(comments.createdAt, comments.id)
    .limit(page.pageSize)
    .offset((page.page - 1) * page.pageSize)
    .all()
  return { items: toComments(db, rows), page: page.page, pageSize: page.pageSize, total }
}

export function addComment(
  db: Db,
  target: CommentTargetRef,
  author: SessionUser,
  body: string,
): Comment {
  const row = db
    .insert(comments)
    .values({ targetType: target.kind, targetId: target.id, authorId: author.id, body })
    .returning()
    .get()
  return toComments(db, [row])[0]!
}

function findLiveComment(db: Db, id: string): CommentRow {
  const row = db.select().from(comments).where(eq(comments.id, id)).get()
  if (!row || row.deletedAt) throw problems.notFound('There is no such comment.')
  return row
}

export function editComment(db: Db, id: string, user: SessionUser, body: string): Comment {
  const row = findLiveComment(db, id)
  if (row.authorId !== user.id) throw problems.forbidden('Only its author can edit a comment.')
  const updated = db
    .update(comments)
    .set({ body, editedAt: new Date() })
    .where(eq(comments.id, id))
    .returning()
    .get()
  return toComments(db, [updated])[0]!
}

/**
 * Soft-deletes a comment: its author, the owner of the deck it is on, or a moderator may.
 * The body is cleared so the text is really gone.
 */
export function removeComment(db: Db, id: string, user: SessionUser): void {
  const row = findLiveComment(db, id)
  let allowed = row.authorId === user.id || user.role === 'moderator' || user.role === 'admin'
  if (!allowed && row.targetType === 'deck') {
    const deck = db
      .select({ ownerId: decks.ownerId })
      .from(decks)
      .where(eq(decks.id, row.targetId))
      .get()
    allowed = deck?.ownerId === user.id
  }
  if (!allowed) throw problems.forbidden('You cannot delete this comment.')
  db.update(comments)
    .set({ deletedAt: new Date(), deletedById: user.id, body: '' })
    .where(eq(comments.id, id))
    .run()
}

/** Newest live comments on cards and published decks. */
export function recentComments(
  db: Db,
  query: { page: number; pageSize: number; kind?: 'card' | 'deck' },
) {
  const conditions: SQL[] = [
    isNull(comments.deletedAt),
    sql`(${comments.targetType} = 'card' or exists (select 1 from ${decks} where ${decks.id} = ${comments.targetId} and ${decks.visibility} = 'published'))`,
  ]
  if (query.kind) conditions.push(eq(comments.targetType, query.kind))
  const where = and(...conditions)
  const total = db.select({ n: count() }).from(comments).where(where).get()?.n ?? 0
  const rows = db
    .select()
    .from(comments)
    .where(where)
    .orderBy(desc(comments.createdAt), desc(comments.id))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize)
    .all()
  return { items: toComments(db, rows), page: query.page, pageSize: query.pageSize, total }
}

/** Who may comment on a deck: anyone on a published deck, and the owner on any of theirs. */
export function assertCanCommentOnDeck(deck: DeckRow, user: SessionUser): void {
  if (!canView(deck, user)) throw problems.notFound('There is no such deck.')
  if (deck.visibility !== 'published' && deck.ownerId !== user.id) {
    throw problems.forbidden('Comments are open once the deck is published.')
  }
}

// ---------------------------------------------------------------------------
// Ratings and views
// ---------------------------------------------------------------------------

/** The same average/count the card detail reports, plus the user's own stars. */
export function ratingState(db: Db, cardId: string, userId: string | null) {
  const summary = db
    .select({
      average: sql<number | null>`avg(${cardRatings.stars})`,
      count: sql<number>`count(*)`,
    })
    .from(cardRatings)
    .where(eq(cardRatings.cardId, cardId))
    .get()
  const mine = userId
    ? db
        .select({ stars: cardRatings.stars })
        .from(cardRatings)
        .where(and(eq(cardRatings.cardId, cardId), eq(cardRatings.userId, userId)))
        .get()
    : undefined
  return {
    rating: { average: summary?.average ?? null, count: summary?.count ?? 0 },
    mine: mine?.stars ?? null,
  }
}

export function setRating(db: Db, cardId: string, userId: string, stars: number | null) {
  if (stars === null) {
    db.delete(cardRatings)
      .where(and(eq(cardRatings.cardId, cardId), eq(cardRatings.userId, userId)))
      .run()
  } else {
    db.insert(cardRatings)
      .values({ cardId, userId, stars })
      .onConflictDoUpdate({
        target: [cardRatings.cardId, cardRatings.userId],
        set: { stars, updatedAt: new Date() },
      })
      .run()
  }
  return ratingState(db, cardId, userId)
}

export const utcDay = (date = new Date()) => date.toISOString().slice(0, 10)

export function recordView(db: Db, cardId: string, now = new Date()): void {
  db.insert(cardViewCounts)
    .values({ cardId, day: utcDay(now), count: 1 })
    .onConflictDoUpdate({
      target: [cardViewCounts.cardId, cardViewCounts.day],
      set: { count: sql`${cardViewCounts.count} + 1` },
    })
    .run()
}

export function popularCards(db: Db, days: number, limit: number, now = new Date()) {
  const since = utcDay(new Date(now.getTime() - (days - 1) * 86_400_000))
  const rows = db
    .select({ cardId: cardViewCounts.cardId, views: sql<number>`sum(${cardViewCounts.count})` })
    .from(cardViewCounts)
    .where(sql`${cardViewCounts.day} >= ${since}`)
    .groupBy(cardViewCounts.cardId)
    .orderBy(sql`2 desc`, cardViewCounts.cardId)
    .limit(limit)
    .all()
  const summaries = cardSummariesInOrder(
    db,
    rows.map((r) => r.cardId),
  )
  const views = new Map(rows.map((r) => [r.cardId, r.views]))
  return { items: summaries.map((card) => ({ views: views.get(card.id) ?? 0, card })) }
}
