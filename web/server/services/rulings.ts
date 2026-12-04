import { and, asc, count, eq, inArray, isNotNull, isNull, ne, or } from 'drizzle-orm'
import type { z } from 'zod'
import type { Clarification, Faq, MentioningFaq, RelatedRef } from '../../shared/api/cards'
import type { RulingsIndex, RulingsIndexEntry } from '../../shared/api/rulings'
import type { Db } from '../db/client'
import { cards, clarifications, faqRelated, faqs, planets } from '../db/schema'

/** FAQ entries and clarifications for one card or one planet, in position order. */
export function loadRulings(
  db: Db,
  target: { cardId: string } | { planetId: string },
): { faqs: z.infer<typeof Faq>[]; clarifications: z.infer<typeof Clarification>[] } {
  const faqWhere =
    'cardId' in target ? eq(faqs.cardId, target.cardId) : eq(faqs.planetId, target.planetId)
  const faqRows = db.select().from(faqs).where(faqWhere).orderBy(asc(faqs.position)).all()

  const related = faqRows.length
    ? db
        .select({
          faqId: faqRelated.faqId,
          cardSlug: cards.slug,
          cardName: cards.name,
          planetSlug: planets.slug,
          planetName: planets.name,
        })
        .from(faqRelated)
        .leftJoin(cards, eq(cards.id, faqRelated.cardId))
        .leftJoin(planets, eq(planets.id, faqRelated.planetId))
        .where(
          inArray(
            faqRelated.faqId,
            faqRows.map((f) => f.id),
          ),
        )
        .all()
    : []

  const clarificationWhere =
    'cardId' in target
      ? eq(clarifications.cardId, target.cardId)
      : eq(clarifications.planetId, target.planetId)

  return {
    faqs: faqRows.map((f) => ({
      position: f.position,
      question: f.question,
      answer: f.answer,
      related: related
        .filter((r) => r.faqId === f.id)
        .flatMap((r): z.infer<typeof RelatedRef>[] => {
          if (r.cardSlug && r.cardName) {
            return [{ kind: 'card', slug: r.cardSlug, name: r.cardName }]
          }
          if (r.planetSlug && r.planetName) {
            return [{ kind: 'planet', slug: r.planetSlug, name: r.planetName }]
          }
          return []
        }),
    })),
    clarifications: db
      .select()
      .from(clarifications)
      .where(clarificationWhere)
      .orderBy(asc(clarifications.position))
      .all()
      .map((c) => ({ position: c.position, text: c.text, source: c.source })),
  }
}

/**
 * FAQ entries that belong to other cards or planets but name this card as related, each
 * with the card or planet it is filed under.
 */
export function loadFaqsMentioningCard(db: Db, cardId: string): z.infer<typeof MentioningFaq>[] {
  const rows = db
    .select({
      faqId: faqs.id,
      position: faqs.position,
      question: faqs.question,
      answer: faqs.answer,
      cardSlug: cards.slug,
      cardName: cards.name,
      planetSlug: planets.slug,
      planetName: planets.name,
    })
    .from(faqRelated)
    .innerJoin(faqs, eq(faqs.id, faqRelated.faqId))
    .leftJoin(cards, eq(cards.id, faqs.cardId))
    .leftJoin(planets, eq(planets.id, faqs.planetId))
    .where(and(eq(faqRelated.cardId, cardId), or(isNull(faqs.cardId), ne(faqs.cardId, cardId))))
    .orderBy(asc(cards.name), asc(planets.name), asc(faqs.position))
    .all()
  if (rows.length === 0) return []

  const related = db
    .select({
      faqId: faqRelated.faqId,
      cardSlug: cards.slug,
      cardName: cards.name,
      planetSlug: planets.slug,
      planetName: planets.name,
    })
    .from(faqRelated)
    .leftJoin(cards, eq(cards.id, faqRelated.cardId))
    .leftJoin(planets, eq(planets.id, faqRelated.planetId))
    .where(
      inArray(
        faqRelated.faqId,
        rows.map((r) => r.faqId),
      ),
    )
    .all()

  const seen = new Set<string>()
  return rows.flatMap((r): z.infer<typeof MentioningFaq>[] => {
    if (seen.has(r.faqId)) return []
    seen.add(r.faqId)
    const on: z.infer<typeof RelatedRef> | null =
      r.cardSlug && r.cardName
        ? { kind: 'card', slug: r.cardSlug, name: r.cardName }
        : r.planetSlug && r.planetName
          ? { kind: 'planet', slug: r.planetSlug, name: r.planetName }
          : null
    if (!on) return []
    return [
      {
        on,
        faq: {
          position: r.position,
          question: r.question,
          answer: r.answer,
          related: related.filter((x) => x.faqId === r.faqId).flatMap(toRelatedRef),
        },
      },
    ]
  })
}

function toRelatedRef(r: {
  cardSlug: string | null
  cardName: string | null
  planetSlug: string | null
  planetName: string | null
}): z.infer<typeof RelatedRef>[] {
  if (r.cardSlug && r.cardName) return [{ kind: 'card', slug: r.cardSlug, name: r.cardName }]
  if (r.planetSlug && r.planetName) {
    return [{ kind: 'planet', slug: r.planetSlug, name: r.planetName }]
  }
  return []
}

/** Every card and planet with FAQ entries or clarifications of its own, by name, with counts. */
export function listRulingsIndex(db: Db, kind?: RulingsIndexEntry['kind']): RulingsIndex {
  const entries = new Map<string, RulingsIndexEntry>()
  const entryFor = (
    key: string,
    base: Omit<RulingsIndexEntry, 'faqCount' | 'clarificationCount'>,
  ) => {
    let entry = entries.get(key)
    if (!entry) {
      entry = { ...base, faqCount: 0, clarificationCount: 0 }
      entries.set(key, entry)
    }
    return entry
  }

  if (kind !== 'planet') {
    const cardColumns = {
      slug: cards.slug,
      name: cards.name,
      faction: cards.faction,
      type: cards.type,
    }
    for (const row of db
      .select({ ...cardColumns, n: count() })
      .from(faqs)
      .innerJoin(cards, eq(cards.id, faqs.cardId))
      .groupBy(cards.id)
      .all()) {
      const { n, ...card } = row
      entryFor(`card:${card.slug}`, { kind: 'card', ...card }).faqCount = n
    }
    for (const row of db
      .select({ ...cardColumns, n: count() })
      .from(clarifications)
      .innerJoin(cards, eq(cards.id, clarifications.cardId))
      .groupBy(cards.id)
      .all()) {
      const { n, ...card } = row
      entryFor(`card:${card.slug}`, { kind: 'card', ...card }).clarificationCount = n
    }
  }

  if (kind !== 'card') {
    const planetColumns = { slug: planets.slug, name: planets.name }
    for (const row of db
      .select({ ...planetColumns, n: count() })
      .from(faqs)
      .innerJoin(planets, eq(planets.id, faqs.planetId))
      .where(isNotNull(faqs.planetId))
      .groupBy(planets.id)
      .all()) {
      entryFor(`planet:${row.slug}`, {
        kind: 'planet',
        slug: row.slug,
        name: row.name,
        faction: null,
        type: null,
      }).faqCount = row.n
    }
    for (const row of db
      .select({ ...planetColumns, n: count() })
      .from(clarifications)
      .innerJoin(planets, eq(planets.id, clarifications.planetId))
      .where(isNotNull(clarifications.planetId))
      .groupBy(planets.id)
      .all()) {
      entryFor(`planet:${row.slug}`, {
        kind: 'planet',
        slug: row.slug,
        name: row.name,
        faction: null,
        type: null,
      }).clarificationCount = row.n
    }
  }

  const items = [...entries.values()].sort(
    (a, b) => a.name.localeCompare(b.name, 'en-GB') || a.kind.localeCompare(b.kind),
  )
  return {
    items,
    totals: {
      faqs: items.reduce((sum, e) => sum + e.faqCount, 0),
      clarifications: items.reduce((sum, e) => sum + e.clarificationCount, 0),
    },
  }
}
