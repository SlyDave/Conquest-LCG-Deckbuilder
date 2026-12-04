import { and, asc, count, eq, inArray, sql, type SQL } from 'drizzle-orm'
import type { z } from 'zod'
import type { SessionUser } from '../../shared/api/auth'
import type {
  CreateDeckBody,
  Deck,
  DeckListQuery,
  DeckPage,
  DeckSearchQuery,
  DeckStats,
  DeckSummary,
  DeckValidation,
  UpdateDeckBody,
} from '../../shared/api/decks'
import { PROBLEM_TYPES, type ProblemFieldError } from '../../shared/api/problem'
import type { CardType, DeckSection, DeckTag, Faction } from '../../shared/domain'
import {
  DEFAULT_FORMAT,
  signatureSquadOf,
  validateDeck,
  type DeckCardEntry,
  type DeckInput,
  type FormatSlug,
} from '../../shared/rules'
import type { Db } from '../db/client'
import {
  comments,
  deckCards,
  deckLikes,
  deckTags,
  decks,
  packs,
  signatureSquads,
  users,
  cards as cardsTable,
} from '../db/schema'
import { ApiProblem, problems } from '../utils/problem'
import { loadCardSummaries } from './cards'
import { formatOf, getRulesData, type RulesData, type ServerCard } from './rules-data'

export type DeckRow = typeof decks.$inferSelect

const BASE62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
export const PUBLIC_KEY_LENGTH = 12

/**
 * A short, URL-safe, cryptographically random key (12 base62 characters, about 71 bits).
 * Bytes of 248 and above are discarded so every character is equally likely.
 */
export function generatePublicKey(length = PUBLIC_KEY_LENGTH): string {
  let key = ''
  while (key.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length * 2))
    for (const byte of bytes) {
      if (byte >= 248) continue
      key += BASE62[byte % 62]
      if (key.length === length) break
    }
  }
  return key
}

/** The deck_cards section a main-deck card is stored under (by its type). */
export function sectionFor(card: Pick<ServerCard, 'type' | 'isPledge'>): DeckSection {
  if (card.isPledge) return 'pledge'
  switch (card.type) {
    case 'army':
    case 'attachment':
    case 'event':
    case 'support':
    case 'synapse':
      return card.type
    default:
      return 'army'
  }
}

/** Sums repeated lines and drops the warlord's signature squad (always derived from the warlord). */
export function normaliseMainDeck(
  entries: readonly DeckCardEntry[],
  warlord: ServerCard | undefined,
): DeckCardEntry[] {
  const squad = new Set(warlord ? signatureSquadOf(warlord).map((e) => e.slug) : [])
  const totals = new Map<string, number>()
  for (const entry of entries) {
    if (squad.has(entry.slug)) continue
    totals.set(entry.slug, (totals.get(entry.slug) ?? 0) + entry.quantity)
  }
  return [...totals].map(([slug, quantity]) => ({ slug, quantity }))
}

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------

export function findDeckRow(db: Db, key: string): DeckRow | undefined {
  return db.select().from(decks).where(eq(decks.publicKey, key)).get()
}

export function canView(deck: DeckRow, viewer: SessionUser | null): boolean {
  return deck.visibility !== 'private' || viewer?.id === deck.ownerId
}

/** The deck, if the viewer may see it; a 404 problem otherwise (private decks stay hidden). */
export function requireVisibleDeck(db: Db, key: string, viewer: SessionUser | null): DeckRow {
  const deck = findDeckRow(db, key)
  if (!deck || !canView(deck, viewer)) throw problems.notFound(`There is no deck “${key}”.`)
  return deck
}

/** The deck, if the user owns it (administrators may also act on any deck when `admin`). */
export function requireOwnDeck(
  db: Db,
  key: string,
  user: SessionUser,
  options: { allowAdmin?: boolean } = {},
): DeckRow {
  const deck = requireVisibleDeck(db, key, user)
  if (deck.ownerId === user.id) return deck
  if (options.allowAdmin && user.role === 'admin') return deck
  throw problems.forbidden('Only the deck’s owner can do that.')
}

function mainDeckOf(db: Db, deckId: string, data: RulesData): DeckCardEntry[] {
  return db
    .select({ cardId: deckCards.cardId, quantity: deckCards.quantity })
    .from(deckCards)
    .where(eq(deckCards.deckId, deckId))
    .all()
    .flatMap((r) => {
      const card = data.byId.get(r.cardId)
      return card ? [{ slug: card.slug, quantity: r.quantity }] : []
    })
}

function slugOf(data: RulesData, id: string | null): string | null {
  return id ? (data.byId.get(id)?.slug ?? null) : null
}

export function deckInputOf(db: Db, deck: DeckRow, data = getRulesData(db)): DeckInput {
  return {
    name: deck.name,
    warlord: slugOf(data, deck.warlordId) ?? '',
    allyFaction: deck.allyFaction,
    pledge: slugOf(data, deck.pledgeCardId),
    synapse: slugOf(data, deck.synapseCardId),
    format: data.formatSlugById.get(deck.formatId ?? '') ?? DEFAULT_FORMAT,
    cards: mainDeckOf(db, deck.id, data),
  }
}

export function validateStoredDeck(db: Db, deck: DeckRow): DeckValidation {
  const data = getRulesData(db)
  return validateDeck(deckInputOf(db, deck, data), data.lookup, formatOf(data, deck.formatId))
}

function tagsOf(db: Db, deckIds: readonly string[]): Map<string, DeckTag[]> {
  const map = new Map<string, DeckTag[]>()
  if (deckIds.length === 0) return map
  for (const t of db
    .select()
    .from(deckTags)
    .where(inArray(deckTags.deckId, [...deckIds]))
    .orderBy(asc(deckTags.tag))
    .all()) {
    map.set(t.deckId, [...(map.get(t.deckId) ?? []), t.tag])
  }
  return map
}

function likeCount(db: Db, deckId: string): number {
  return db.select({ n: count() }).from(deckLikes).where(eq(deckLikes.deckId, deckId)).get()?.n ?? 0
}

export function toDeckResponse(db: Db, deck: DeckRow, viewer: SessionUser | null): Deck {
  const data = getRulesData(db)
  const input = deckInputOf(db, deck, data)
  const validation = validateDeck(input, data.lookup, formatOf(data, deck.formatId))
  const warlord = data.byId.get(deck.warlordId)
  const squad = warlord ? signatureSquadOf(warlord) : []
  const idOf = (slug: string) => data.bySlug.get(slug)?.id
  const ids = [
    deck.warlordId,
    deck.pledgeCardId,
    deck.synapseCardId,
    ...squad.map((e) => idOf(e.slug)),
    ...input.cards.map((e) => idOf(e.slug)),
  ].filter((id): id is string => Boolean(id))
  const summaries = loadCardSummaries(db, ids)
  const entries = (list: readonly DeckCardEntry[]) =>
    list
      .flatMap((e) => {
        const card = summaries.get(idOf(e.slug) ?? '')
        return card ? [{ quantity: e.quantity, card }] : []
      })
      .sort((a, b) => a.card.name.localeCompare(b.card.name, 'en'))

  const owner = db
    .select({ username: users.username, displayName: users.displayName })
    .from(users)
    .where(eq(users.id, deck.ownerId))
    .get()!
  const formatSlug = (data.formatSlugById.get(deck.formatId ?? '') ?? DEFAULT_FORMAT) as FormatSlug
  const source = deck.copiedFromId
    ? db.select().from(decks).where(eq(decks.id, deck.copiedFromId)).get()
    : undefined
  const likedByMe = viewer
    ? db
        .select({ n: count() })
        .from(deckLikes)
        .where(and(eq(deckLikes.deckId, deck.id), eq(deckLikes.userId, viewer.id)))
        .get()!.n > 0
    : false
  const commentCount =
    db
      .select({ n: count() })
      .from(comments)
      .where(
        and(
          eq(comments.targetType, 'deck'),
          eq(comments.targetId, deck.id),
          sql`${comments.deletedAt} is null`,
        ),
      )
      .get()?.n ?? 0

  return {
    key: deck.publicKey,
    name: deck.name,
    description: deck.description,
    owner,
    isOwner: viewer?.id === deck.ownerId,
    visibility: deck.visibility,
    publishedAt: deck.publishedAt?.toISOString() ?? null,
    createdAt: deck.createdAt.toISOString(),
    updatedAt: deck.updatedAt.toISOString(),
    format: { slug: formatSlug, name: data.formats[formatSlug].name },
    warlord: summaries.get(deck.warlordId)!,
    allyFaction: deck.allyFaction,
    pledge: deck.pledgeCardId ? (summaries.get(deck.pledgeCardId) ?? null) : null,
    synapse: deck.synapseCardId ? (summaries.get(deck.synapseCardId) ?? null) : null,
    signatureSquad: entries(squad),
    cards: entries(input.cards),
    tags: tagsOf(db, [deck.id]).get(deck.id) ?? [],
    likes: { count: likeCount(db, deck.id), likedByMe },
    commentCount,
    copiedFrom:
      source && canView(source, viewer) ? { key: source.publicKey, name: source.name } : null,
    validation,
  }
}

// ---------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------

/** Resolves the slugs of a deck write to cards, answering unknown slugs with a 400 problem. */
function resolveWrite(data: RulesData, body: UpdateDeckBody) {
  const errors: ProblemFieldError[] = []
  const find = (slug: string | null | undefined, path: string) => {
    if (slug === null || slug === undefined) return slug
    const card = data.bySlug.get(slug)
    if (!card) {
      errors.push({
        location: 'body',
        path,
        message: `There is no card “${slug}”.`,
        code: 'unknown_card',
      })
    }
    return card
  }
  const warlord = find(body.warlord, 'warlord')
  const pledge = find(body.pledge, 'pledge')
  const synapse = find(body.synapse, 'synapse')
  body.cards?.forEach((entry, i) => find(entry.slug, `cards.${i}.slug`))
  if (warlord && warlord.type !== 'warlord') {
    errors.push({
      location: 'body',
      path: 'warlord',
      message: `${warlord.name} is not a warlord.`,
      code: 'not_a_warlord',
    })
  }
  if (errors.length > 0) throw problems.validation(errors, 'Some cards could not be found.')
  return { warlord, pledge, synapse }
}

export function deckInvalidProblem(validation: DeckValidation, detail: string): ApiProblem {
  return new ApiProblem(409, detail, {
    type: PROBLEM_TYPES.deckInvalid,
    title: 'Deck breaks the rules',
    errors: validation.errors.map((issue) => ({
      location: 'body',
      path: issue.card ?? '',
      message: issue.message,
      code: issue.code,
    })),
  })
}

function writeCards(db: Db, deckId: string, data: RulesData, entries: readonly DeckCardEntry[]) {
  db.delete(deckCards).where(eq(deckCards.deckId, deckId)).run()
  const rows = entries.flatMap((e) => {
    const card = data.bySlug.get(e.slug)
    return card
      ? [{ deckId, cardId: card.id, quantity: e.quantity, section: sectionFor(card) }]
      : []
  })
  if (rows.length > 0) db.insert(deckCards).values(rows).run()
}

function writeTags(db: Db, deckId: string, tags: readonly DeckTag[]) {
  db.delete(deckTags).where(eq(deckTags.deckId, deckId)).run()
  if (tags.length > 0) {
    db.insert(deckTags)
      .values([...new Set(tags)].map((tag) => ({ deckId, tag })))
      .run()
  }
}

function insertWithFreshKey(db: Db, values: Omit<typeof decks.$inferInsert, 'publicKey'>) {
  for (let attempt = 0; ; attempt++) {
    try {
      return db
        .insert(decks)
        .values({ ...values, publicKey: generatePublicKey() })
        .returning()
        .get()
    } catch (error) {
      const clash =
        error instanceof Error && /UNIQUE constraint failed: decks\.public_key/.test(error.message)
      if (!clash || attempt >= 4) throw error
    }
  }
}

export function createDeck(db: Db, owner: SessionUser, body: CreateDeckBody): DeckRow {
  const data = getRulesData(db)
  const { warlord, pledge, synapse } = resolveWrite(data, body)
  return db.transaction((tx) => {
    const deck = insertWithFreshKey(tx as unknown as Db, {
      ownerId: owner.id,
      name: body.name,
      description: body.description,
      warlordId: warlord!.id,
      allyFaction: body.allyFaction,
      pledgeCardId: pledge?.id ?? null,
      synapseCardId: synapse?.id ?? null,
      formatId: data.formatIds.get(body.format) ?? null,
    })
    writeCards(tx as unknown as Db, deck.id, data, normaliseMainDeck(body.cards, warlord!))
    writeTags(tx as unknown as Db, deck.id, body.tags)
    return deck
  })
}

/**
 * Applies a partial update. A published deck must stay valid: the change is rolled back and
 * answered with 409 if it would break the rules.
 */
export function updateDeck(db: Db, deck: DeckRow, body: UpdateDeckBody): DeckRow {
  const data = getRulesData(db)
  const { warlord, pledge, synapse } = resolveWrite(data, body)
  const newWarlord = warlord ?? data.byId.get(deck.warlordId)
  return db.transaction((tx) => {
    const t = tx as unknown as Db
    const set: Partial<typeof decks.$inferInsert> = { updatedAt: new Date() }
    if (body.name !== undefined) set.name = body.name
    if (body.description !== undefined) set.description = body.description
    if (warlord) set.warlordId = warlord.id
    if (body.allyFaction !== undefined) set.allyFaction = body.allyFaction
    if (body.pledge !== undefined) set.pledgeCardId = pledge?.id ?? null
    if (body.synapse !== undefined) set.synapseCardId = synapse?.id ?? null
    if (body.format !== undefined) set.formatId = data.formatIds.get(body.format) ?? null
    if (body.visibility !== undefined && deck.visibility !== 'published') {
      set.visibility = body.visibility
    }
    if (body.visibility !== undefined && deck.visibility === 'published') {
      throw new ApiProblem(409, 'Unpublish the deck before making it private or unlisted.')
    }
    t.update(decks).set(set).where(eq(decks.id, deck.id)).run()
    if (body.cards !== undefined) {
      writeCards(t, deck.id, data, normaliseMainDeck(body.cards, newWarlord))
    } else if (warlord && warlord.id !== deck.warlordId) {
      // A new warlord brings a new squad: drop any of its cards from the main deck.
      writeCards(t, deck.id, data, normaliseMainDeck(mainDeckOf(t, deck.id, data), warlord))
    }
    if (body.tags !== undefined) writeTags(t, deck.id, body.tags)
    const updated = t.select().from(decks).where(eq(decks.id, deck.id)).get()!
    if (updated.visibility === 'published') {
      const validation = validateStoredDeck(t, updated)
      if (!validation.valid) {
        throw deckInvalidProblem(
          validation,
          'A published deck must follow the deck-building rules; this change would break them. Unpublish the deck to save it as a draft.',
        )
      }
    }
    return updated
  })
}

export function copyDeck(db: Db, source: DeckRow, owner: SessionUser): DeckRow {
  const data = getRulesData(db)
  const input = deckInputOf(db, source, data)
  const prefix = 'Copy of '
  const name =
    source.ownerId === owner.id || prefix.length + source.name.length > 27
      ? source.name
      : `${prefix}${source.name}`
  return db.transaction((tx) => {
    const t = tx as unknown as Db
    const deck = insertWithFreshKey(t, {
      ownerId: owner.id,
      name,
      description: source.description,
      warlordId: source.warlordId,
      allyFaction: source.allyFaction,
      pledgeCardId: source.pledgeCardId,
      synapseCardId: source.synapseCardId,
      formatId: source.formatId,
      copiedFromId: source.id,
    })
    writeCards(t, deck.id, data, input.cards)
    writeTags(t, deck.id, tagsOf(t, [source.id]).get(source.id) ?? [])
    return deck
  })
}

export function publishDeck(db: Db, deck: DeckRow): DeckRow {
  const validation = validateStoredDeck(db, deck)
  if (!validation.valid) {
    throw deckInvalidProblem(
      validation,
      'The deck breaks the deck-building rules, so it cannot be published yet.',
    )
  }
  return db
    .update(decks)
    .set({ visibility: 'published', publishedAt: new Date(), updatedAt: new Date() })
    .where(eq(decks.id, deck.id))
    .returning()
    .get()
}

export function unpublishDeck(db: Db, deck: DeckRow): DeckRow {
  return db
    .update(decks)
    .set({ visibility: 'private', publishedAt: null, updatedAt: new Date() })
    .where(eq(decks.id, deck.id))
    .returning()
    .get()
}

export function deleteDeck(db: Db, deck: DeckRow): void {
  db.transaction((tx) => {
    tx.delete(comments)
      .where(and(eq(comments.targetType, 'deck'), eq(comments.targetId, deck.id)))
      .run()
    tx.update(decks).set({ copiedFromId: null }).where(eq(decks.copiedFromId, deck.id)).run()
    tx.delete(decks).where(eq(decks.id, deck.id)).run()
  })
}

export function setLike(db: Db, deck: DeckRow, user: SessionUser, liked: boolean) {
  if (liked) {
    db.insert(deckLikes).values({ deckId: deck.id, userId: user.id }).onConflictDoNothing().run()
  } else {
    db.delete(deckLikes)
      .where(and(eq(deckLikes.deckId, deck.id), eq(deckLikes.userId, user.id)))
      .run()
  }
  return { liked, count: likeCount(db, deck.id) }
}

// ---------------------------------------------------------------------------
// Lists and search
// ---------------------------------------------------------------------------

export type DeckScope =
  | { kind: 'published' }
  | { kind: 'owner'; userId: string; includePrivate: boolean }
  | { kind: 'liked'; userId: string }

const likeCountSql = sql<number>`(select count(*) from ${deckLikes} where ${deckLikes.deckId} = ${decks.id})`

/** `(?, ?, …)` for an `in` clause; never empty. */
function list(values: readonly string[]): SQL {
  const items = values.length > 0 ? values : ['']
  return sql`(${sql.join(
    items.map((v) => sql`${v}`),
    sql`, `,
  )})`
}

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`)
}

export function listDecks(
  db: Db,
  scope: DeckScope,
  query: DeckListQuery & Partial<DeckSearchQuery>,
): DeckPage {
  const data = getRulesData(db)
  const where: SQL[] = []
  const warlord = sql`w`
  switch (scope.kind) {
    case 'published':
      where.push(eq(decks.visibility, 'published'))
      break
    case 'owner':
      where.push(eq(decks.ownerId, scope.userId))
      if (!scope.includePrivate) where.push(eq(decks.visibility, 'published'))
      break
    case 'liked':
      where.push(eq(decks.visibility, 'published'))
      where.push(
        sql`exists (select 1 from ${deckLikes} where ${deckLikes.deckId} = ${decks.id} and ${deckLikes.userId} = ${scope.userId})`,
      )
      break
  }

  for (const word of (query.q ?? '').split(/\s+/).filter(Boolean)) {
    where.push(sql`${decks.name} like ${`%${escapeLike(word)}%`} escape '\\' collate nocase`)
  }
  if (query.creator) {
    where.push(
      sql`lower(${users.username}) like ${`%${escapeLike(query.creator.toLowerCase())}%`} escape '\\'`,
    )
  }
  if (query.warlord) where.push(sql`${warlord}.slug in ${list(query.warlord)}`)
  if (query.faction) where.push(sql`${warlord}.faction in ${list(query.faction)}`)
  if (query.ally) where.push(inArray(decks.allyFaction, query.ally as Faction[]))
  if (query.visibility) where.push(inArray(decks.visibility, query.visibility))
  for (const tag of query.tag ?? []) {
    where.push(
      sql`exists (select 1 from ${deckTags} where ${deckTags.deckId} = ${decks.id} and ${deckTags.tag} = ${tag})`,
    )
  }
  if (query.format) {
    const ids = query.format.map((slug) => data.formatIds.get(slug) ?? '')
    const conditions = [inArray(decks.formatId, ids)]
    if (query.format.includes(DEFAULT_FORMAT)) conditions.push(sql`${decks.formatId} is null`)
    where.push(sql`(${sql.join(conditions, sql` or `)})`)
  }
  for (const slug of query.containsCard ?? []) {
    const id = data.bySlug.get(slug)?.id ?? ''
    where.push(sql`(${decks.warlordId} = ${id} or ${decks.pledgeCardId} = ${id} or ${decks.synapseCardId} = ${id}
      or exists (select 1 from ${deckCards} where ${deckCards.deckId} = ${decks.id} and ${deckCards.cardId} = ${id})
      or exists (select 1 from ${signatureSquads} where ${signatureSquads.warlordId} = ${decks.warlordId} and ${signatureSquads.cardId} = ${id}))`)
  }
  if (query.pack) {
    const allowed = db
      .select({ id: packs.id })
      .from(packs)
      .where(inArray(packs.slug, query.pack))
      .all()
      .map((p) => p.id)
    const packList = list(allowed)
    const outside = (column: SQL) =>
      sql`(select ${cardsTable.packId} from ${cardsTable} where ${cardsTable.id} = ${column}) not in ${packList}`
    where.push(sql`not (${outside(sql`${decks.warlordId}`)})`)
    where.push(sql`(${decks.pledgeCardId} is null or not (${outside(sql`${decks.pledgeCardId}`)}))`)
    where.push(
      sql`(${decks.synapseCardId} is null or not (${outside(sql`${decks.synapseCardId}`)}))`,
    )
    where.push(sql`not exists (select 1 from ${deckCards} inner join ${cardsTable} on ${cardsTable.id} = ${deckCards.cardId}
      where ${deckCards.deckId} = ${decks.id} and ${cardsTable.packId} not in ${packList})`)
    where.push(sql`not exists (select 1 from ${signatureSquads} inner join ${cardsTable} on ${cardsTable.id} = ${signatureSquads.cardId}
      where ${signatureSquads.warlordId} = ${decks.warlordId} and ${cardsTable.packId} not in ${packList})`)
  }

  const from = sql`${decks} inner join ${users} on ${users.id} = ${decks.ownerId} inner join ${cardsTable} as w on w.id = ${decks.warlordId}`
  const whereClause = where.length > 0 ? sql` where ${sql.join(where, sql` and `)}` : sql``
  const total =
    db.all<{ n: number }>(sql`select count(*) as n from ${from}${whereClause}`)[0]?.n ?? 0

  const order = query.order ?? (query.sort === 'name' ? 'asc' : 'desc')
  const direction = order === 'asc' ? sql`asc` : sql`desc`
  const sortColumn = {
    published: sql`coalesce(${decks.publishedAt}, ${decks.updatedAt})`,
    updated: sql`${decks.updatedAt}`,
    name: sql`${decks.name} collate nocase`,
    likes: likeCountSql,
  }[query.sort]
  const offset = (query.page - 1) * query.pageSize
  const ids = db
    .all<{ id: string }>(
      sql`select ${decks.id} as id from ${from}${whereClause} order by ${sortColumn} ${direction}, ${decks.id} desc limit ${query.pageSize} offset ${offset}`,
    )
    .map((r) => r.id)

  return { items: deckSummaries(db, ids), page: query.page, pageSize: query.pageSize, total }
}

/** Deck summaries by id, in the order given. */
export function deckSummaries(db: Db, ids: readonly string[]): DeckSummary[] {
  if (ids.length === 0) return []
  const data = getRulesData(db)
  const rows = db
    .select({ deck: decks, username: users.username, displayName: users.displayName })
    .from(decks)
    .innerJoin(users, eq(users.id, decks.ownerId))
    .where(inArray(decks.id, [...ids]))
    .all()
  const likes = new Map(
    db
      .select({ deckId: deckLikes.deckId, n: count() })
      .from(deckLikes)
      .where(inArray(deckLikes.deckId, [...ids]))
      .groupBy(deckLikes.deckId)
      .all()
      .map((r) => [r.deckId, r.n]),
  )
  const tags = tagsOf(db, ids)
  const byId = new Map(rows.map((r) => [r.deck.id, r]))
  return ids.flatMap((id) => {
    const row = byId.get(id)
    const warlord = row && data.byId.get(row.deck.warlordId)
    if (!row || !warlord) return []
    const { deck } = row
    return [
      {
        key: deck.publicKey,
        name: deck.name,
        owner: { username: row.username, displayName: row.displayName },
        visibility: deck.visibility,
        format: data.formatSlugById.get(deck.formatId ?? '') ?? DEFAULT_FORMAT,
        warlord: { slug: warlord.slug, name: warlord.name, faction: warlord.faction },
        allyFaction: deck.allyFaction,
        tags: tags.get(id) ?? [],
        likeCount: likes.get(id) ?? 0,
        publishedAt: deck.publishedAt?.toISOString() ?? null,
        updatedAt: deck.updatedAt.toISOString(),
      },
    ]
  })
}

/** Figures for the advanced deck page, over the main deck and the signature squad. */
export function deckStats(db: Db, deck: DeckRow): z.infer<typeof DeckStats> {
  const data = getRulesData(db)
  const input = deckInputOf(db, deck, data)
  const warlord = data.byId.get(deck.warlordId)
  const entries = [...(warlord ? signatureSquadOf(warlord) : []), ...input.cards]
  const byType: Partial<Record<CardType, number>> = {}
  const byFaction: Partial<Record<Faction, number>> = {}
  const curve = new Map<number, number>()
  let cardCount = 0
  let costTotal = 0
  let costed = 0
  let commandIcons = 0
  let shields = 0
  let shieldCards = 0
  for (const entry of entries) {
    const card = data.bySlug.get(entry.slug)
    if (!card) continue
    const n = entry.quantity
    cardCount += n
    byType[card.type] = (byType[card.type] ?? 0) + n
    byFaction[card.faction] = (byFaction[card.faction] ?? 0) + n
    if (card.cost !== null) {
      curve.set(card.cost, (curve.get(card.cost) ?? 0) + n)
      costTotal += card.cost * n
      costed += n
    }
    commandIcons += (card.command ?? 0) * n
    if (card.shields) {
      shields += card.shields * n
      shieldCards += n
    }
  }
  return {
    cardCount,
    byType,
    costCurve: [...curve].sort(([a], [b]) => a - b).map(([cost, count]) => ({ cost, count })),
    averageCost: costed > 0 ? Math.round((costTotal / costed) * 100) / 100 : null,
    byFaction,
    commandIcons,
    shields,
    shieldCards,
  }
}
