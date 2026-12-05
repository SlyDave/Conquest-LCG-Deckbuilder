import { asc, count, eq, isNotNull, sql } from 'drizzle-orm'
import type { z } from 'zod'
import type {
  Cycle,
  FormatDetail,
  FormatSummary,
  Pack,
  PackDetail,
} from '../../shared/api/catalogue'
import type { Db } from '../db/client'
import { cards, cycles, formatBans, formats, packs, planets } from '../db/schema'
import {
  DEFAULT_FORMAT,
  FORMAT_SLUGS,
  isFormatSlug,
  isPackLegal,
  type Format,
} from '../../shared/rules'
import { cardSummariesInOrder, cycleRef, loadCardSummaries } from './cards'
import { listPlanets } from './planets'
import { getRulesData } from './rules-data'

function formatRules(format: Format): z.infer<typeof FormatSummary>['rules'] {
  return {
    allowedPacks: format.allowedPacks ? [...format.allowedPacks].sort() : null,
    banMode: format.banMode,
    errata: format.errata,
    minimumDeckSize: format.minimumDeckSize,
    maxCopies: format.maxCopies,
    deckNameMax: format.deckNameMax,
    pledgeCountsTowardsMinimum: format.pledgeCountsTowardsMinimum,
  }
}

function formatExtras(db: Db, slug: string) {
  if (!isFormatSlug(slug)) return null
  const data = getRulesData(db)
  const format = data.formats[slug]
  return {
    isDefault: slug === DEFAULT_FORMAT,
    pledgeCount: data.cards.filter((c) => c.isPledge && isPackLegal(format, c.pack)).length,
    rules: formatRules(format),
  }
}

type PackRow = typeof packs.$inferSelect
type CycleRow = typeof cycles.$inferSelect

/** Per pack: distinct cards, cards counting copies, and planets. */
function packCounts(db: Db) {
  const cardCounts = new Map(
    db
      .select({
        packId: cards.packId,
        n: count(),
        copies: sql<number>`coalesce(sum(${cards.quantityInPack}), 0)`,
      })
      .from(cards)
      .groupBy(cards.packId)
      .all()
      .map((r) => [r.packId, r]),
  )
  const planetCounts = new Map(
    db
      .select({ packId: planets.packId, n: count() })
      .from(planets)
      .where(isNotNull(planets.packId))
      .groupBy(planets.packId)
      .all()
      .map((r) => [r.packId!, r.n]),
  )
  return (packId: string) => ({
    cardCount: cardCounts.get(packId)?.n ?? 0,
    copyCount: Number(cardCounts.get(packId)?.copies ?? 0),
    planetCount: planetCounts.get(packId) ?? 0,
  })
}

function toPack(
  pack: PackRow,
  cycle: CycleRow,
  counts: ReturnType<ReturnType<typeof packCounts>>,
): z.infer<typeof Pack> {
  return {
    slug: pack.slug,
    name: pack.name,
    kind: pack.kind,
    releaseOrder: pack.releaseOrder,
    official: pack.official,
    cycle: cycleRef(cycle),
    ...counts,
  }
}

export function listPacks(db: Db): z.infer<typeof Pack>[] {
  const counts = packCounts(db)
  return db
    .select({ pack: packs, cycle: cycles })
    .from(packs)
    .innerJoin(cycles, eq(cycles.id, packs.cycleId))
    .orderBy(asc(packs.releaseOrder), asc(packs.name))
    .all()
    .map(({ pack, cycle }) => toPack(pack, cycle, counts(pack.id)))
}

/** A pack with every card in it (and copies per box), its planets and its cycle's other packs. */
export function getPackDetail(db: Db, slug: string): z.infer<typeof PackDetail> | null {
  const row = db
    .select({ pack: packs, cycle: cycles })
    .from(packs)
    .innerJoin(cycles, eq(cycles.id, packs.cycleId))
    .where(eq(packs.slug, slug))
    .get()
  if (!row) return null
  const { pack, cycle } = row
  const contents = db
    .select({ id: cards.id, quantity: cards.quantityInPack })
    .from(cards)
    .where(eq(cards.packId, pack.id))
    .orderBy(asc(cards.name))
    .all()
  const summaries = cardSummariesInOrder(
    db,
    contents.map((c) => c.id),
  )
  const quantities = new Map(contents.map((c) => [c.id, c.quantity]))
  const siblings = db
    .select({ slug: packs.slug, name: packs.name, kind: packs.kind })
    .from(packs)
    .where(eq(packs.cycleId, cycle.id))
    .orderBy(asc(packs.releaseOrder), asc(packs.name))
    .all()
  return {
    ...toPack(pack, cycle, packCounts(db)(pack.id)),
    cards: summaries.map((card) => ({ quantity: quantities.get(card.id) ?? null, card })),
    planets: listPlanets(db, { pack: [pack.slug] }),
    siblings,
  }
}

export function listCycles(db: Db): z.infer<typeof Cycle>[] {
  const allPacks = db.select().from(packs).orderBy(asc(packs.releaseOrder), asc(packs.name)).all()
  return db
    .select()
    .from(cycles)
    .orderBy(asc(cycles.releaseOrder), asc(cycles.name))
    .all()
    .map((cycle) => ({
      ...cycleRef(cycle),
      releaseOrder: cycle.releaseOrder,
      packs: allPacks
        .filter((p) => p.cycleId === cycle.id)
        .map((p) => ({
          slug: p.slug,
          name: p.name,
          releaseOrder: p.releaseOrder,
          kind: p.kind,
        })),
    }))
}

export function listFormats(db: Db): z.infer<typeof FormatSummary>[] {
  const counts = new Map(
    db
      .select({ formatId: formatBans.formatId, n: count() })
      .from(formatBans)
      .groupBy(formatBans.formatId)
      .all()
      .map((r) => [r.formatId, r.n]),
  )
  const order = (slug: string) => (FORMAT_SLUGS as readonly string[]).indexOf(slug)
  return db
    .select()
    .from(formats)
    .all()
    .sort((a, b) => order(a.slug) - order(b.slug))
    .flatMap((f) => {
      const extras = formatExtras(db, f.slug)
      if (!extras) return []
      return [
        {
          slug: f.slug,
          name: f.name,
          description: f.description,
          bannedCount: counts.get(f.id) ?? 0,
          ...extras,
        },
      ]
    })
}

export function getFormatDetail(db: Db, slug: string): z.infer<typeof FormatDetail> | null {
  const format = db.select().from(formats).where(eq(formats.slug, slug)).get()
  const extras = format && formatExtras(db, format.slug)
  if (!format || !extras) return null
  const bans = db
    .select({ cardId: formatBans.cardId, category: formatBans.category })
    .from(formatBans)
    .innerJoin(cards, eq(cards.id, formatBans.cardId))
    .where(eq(formatBans.formatId, format.id))
    .orderBy(asc(formatBans.category), asc(cards.name))
    .all()
  const summaries = loadCardSummaries(
    db,
    bans.map((b) => b.cardId),
  )
  return {
    slug: format.slug,
    name: format.name,
    description: format.description,
    bannedCount: bans.length,
    ...extras,
    banned: bans.flatMap((b) => {
      const card = summaries.get(b.cardId)
      return card ? [{ category: b.category, card }] : []
    }),
  }
}
