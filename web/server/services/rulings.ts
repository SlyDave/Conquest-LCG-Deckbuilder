import { asc, eq, inArray } from 'drizzle-orm'
import type { z } from 'zod'
import type { Clarification, Faq, RelatedRef } from '../../shared/api/cards'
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
