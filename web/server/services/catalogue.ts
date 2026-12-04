import { asc, count, eq } from 'drizzle-orm'
import type { z } from 'zod'
import type { Cycle, FormatDetail, FormatSummary, Pack } from '../../shared/api/catalogue'
import type { Db } from '../db/client'
import { cards, cycles, formatBans, formats, packs } from '../db/schema'
import {
  DEFAULT_FORMAT,
  FORMAT_SLUGS,
  isFormatSlug,
  isPackLegal,
  type Format,
} from '../../shared/rules'
import { cycleRef, loadCardSummaries } from './cards'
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

export function listPacks(db: Db): z.infer<typeof Pack>[] {
  const counts = new Map(
    db
      .select({ packId: cards.packId, n: count() })
      .from(cards)
      .groupBy(cards.packId)
      .all()
      .map((r) => [r.packId, r.n]),
  )
  return db
    .select({ pack: packs, cycle: cycles })
    .from(packs)
    .innerJoin(cycles, eq(cycles.id, packs.cycleId))
    .orderBy(asc(packs.releaseOrder), asc(packs.name))
    .all()
    .map(({ pack, cycle }) => ({
      slug: pack.slug,
      name: pack.name,
      releaseOrder: pack.releaseOrder,
      official: pack.official,
      cycle: cycleRef(cycle),
      cardCount: counts.get(pack.id) ?? 0,
    }))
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
        .map((p) => ({ slug: p.slug, name: p.name, releaseOrder: p.releaseOrder })),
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
