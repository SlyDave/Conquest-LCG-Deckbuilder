import { asc, eq } from 'drizzle-orm'
import {
  DEFAULT_FORMAT,
  FORMAT_SLUGS,
  buildFormats,
  createCardLookup,
  isFormatSlug,
  type Format,
  type FormatSlug,
  type RulesCard,
} from '../../shared/rules'
import type { Db } from '../db/client'
import {
  cardKeywords,
  cardTraits,
  cards,
  cycles,
  formatBans,
  formats,
  packs,
  signatureSquads,
} from '../db/schema'

/** A card as the rules engine and the deck services see it. */
export interface ServerCard extends RulesCard {
  id: string
  cost: number | null
  command: number | null
  shields: number | null
  keywords: readonly string[]
  legacyCode: string | null
}

export interface RulesData {
  cards: readonly ServerCard[]
  bySlug: ReadonlyMap<string, ServerCard>
  byId: ReadonlyMap<string, ServerCard>
  lookup: ReturnType<typeof createCardLookup<ServerCard>>
  formats: Record<FormatSlug, Format>
  /** Database id of each format. */
  formatIds: ReadonlyMap<FormatSlug, string>
  formatSlugById: ReadonlyMap<string, FormatSlug>
}

// Card data only changes when the seed loads, at start-up, so it is read once per database.
const cache = new WeakMap<Db, RulesData>()

export function getRulesData(db: Db): RulesData {
  let data = cache.get(db)
  if (!data) {
    data = loadRulesData(db)
    cache.set(db, data)
  }
  return data
}

/** Forgets the cached card data (after re-seeding a running database). */
export function clearRulesData(db: Db): void {
  cache.delete(db)
}

function loadRulesData(db: Db): RulesData {
  const traits = new Map<string, string[]>()
  for (const t of db.select().from(cardTraits).orderBy(asc(cardTraits.trait)).all()) {
    const list = traits.get(t.cardId) ?? []
    list.push(t.trait)
    traits.set(t.cardId, list)
  }
  const keywords = new Map<string, string[]>()
  for (const k of db.select().from(cardKeywords).orderBy(asc(cardKeywords.keyword)).all()) {
    const list = keywords.get(k.cardId) ?? []
    list.push(k.keyword)
    keywords.set(k.cardId, list)
  }
  const rows = db
    .select({ card: cards, pack: packs.slug })
    .from(cards)
    .innerJoin(packs, eq(packs.id, cards.packId))
    .all()
  const slugById = new Map(rows.map((r) => [r.card.id, r.card.slug]))
  const squads = new Map<string, { slug: string; quantity: number }[]>()
  for (const m of db.select().from(signatureSquads).all()) {
    const list = squads.get(m.warlordId) ?? []
    list.push({ slug: slugById.get(m.cardId)!, quantity: m.quantity })
    squads.set(m.warlordId, list)
  }

  const list: ServerCard[] = rows.map(({ card, pack }) => ({
    id: card.id,
    slug: card.slug,
    name: card.name,
    faction: card.faction,
    loyalty: card.loyalty,
    type: card.type,
    isPledge: card.isPledge,
    traits: traits.get(card.id) ?? [],
    pack,
    deckLimit: card.deckLimit,
    warlord: card.type === 'warlord' ? { signatureSquad: squads.get(card.id) ?? [] } : null,
    cost: card.cost,
    command: card.command,
    shields: card.shields,
    keywords: keywords.get(card.id) ?? [],
    legacyCode: card.legacyCode,
  }))

  const formatRows = db.select().from(formats).all()
  const formatIds = new Map<FormatSlug, string>()
  const formatSlugById = new Map<string, FormatSlug>()
  for (const f of formatRows) {
    if (!isFormatSlug(f.slug)) continue
    formatIds.set(f.slug, f.id)
    formatSlugById.set(f.id, f.slug)
  }
  const bans = new Map<string, string[]>()
  for (const b of db
    .select({ formatId: formatBans.formatId, slug: cards.slug })
    .from(formatBans)
    .innerJoin(cards, eq(cards.id, formatBans.cardId))
    .all()) {
    const slug = formatSlugById.get(b.formatId)
    if (!slug) continue
    bans.set(slug, [...(bans.get(slug) ?? []), b.slug])
  }
  const packList = db
    .select({ slug: packs.slug, cycle: cycles.slug })
    .from(packs)
    .innerJoin(cycles, eq(cycles.id, packs.cycleId))
    .all()
  const built = buildFormats({ banList: bans.get('apoka') ?? [], packs: packList })
  // The database's ban lists are authoritative for every format.
  for (const slug of FORMAT_SLUGS) {
    const list = bans.get(slug)
    if (list) built[slug] = { ...built[slug], banList: new Set(list) }
  }

  return {
    cards: list,
    bySlug: new Map(list.map((c) => [c.slug, c])),
    byId: new Map(list.map((c) => [c.id, c])),
    lookup: createCardLookup(list),
    formats: built,
    formatIds,
    formatSlugById,
  }
}

export function formatOf(data: RulesData, formatId: string | null): Format {
  const slug = (formatId && data.formatSlugById.get(formatId)) || DEFAULT_FORMAT
  return data.formats[slug]
}
