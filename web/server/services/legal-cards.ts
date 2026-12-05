import type { z } from 'zod'
import type { LegalCard, LegalCardsQuery } from '../../shared/api/decks'
import { canInclude, requiresSynapse, type Inclusion } from '../../shared/rules'
import type { Db } from '../db/client'
import { problems } from '../utils/problem'
import { searchCards, type CardFilterOptions } from './cards'
import { getRulesData, type ServerCard } from './rules-data'

type LegalCardItem = z.infer<typeof LegalCard>

/**
 * The builder's card filter: the card search, then `canInclude` for the deck context. Legality
 * is checked before paging, so pages hold only the cards asked for.
 */
export function listLegalCards(db: Db, query: LegalCardsQuery, options: CardFilterOptions = {}) {
  const data = getRulesData(db)
  const warlord = data.bySlug.get(query.warlord)
  if (!warlord || warlord.type !== 'warlord') {
    throw problems.notFound(`There is no warlord “${query.warlord}”.`)
  }
  const pledge = query.pledge ? data.bySlug.get(query.pledge) : undefined
  if (query.pledge && !pledge) throw problems.notFound(`There is no card “${query.pledge}”.`)
  const context = {
    warlord,
    allyFaction: query.ally ?? null,
    format: data.formats[query.format],
    pledge: pledge?.isPledge ? pledge : null,
  }

  const {
    warlord: _w,
    ally: _a,
    pledge: _p,
    format: _f,
    includeIllegal,
    page,
    pageSize,
    ...search
  } = query
  // Every matching card, in the requested order (the catalogue is ~1,000 cards).
  const all = searchCards(db, { ...search, page: 1, pageSize: 5000 }, options).items

  const checked: LegalCardItem[] = []
  for (const card of all) {
    const rules = data.byId.get(card.id)
    if (!rules) continue
    const result = check(rules, warlord, context)
    if (!result.ok && !includeIllegal) continue
    checked.push({
      card,
      legal: result.ok,
      maxCopies: result.maxCopies,
      illegalReason: result.ok ? null : (result.reason ?? 'Not allowed in this deck.'),
      warnings: result.warnings.map((w) => w.message),
    })
  }
  const start = (page - 1) * pageSize
  return { items: checked.slice(start, start + pageSize), page, pageSize, total: checked.length }
}

function check(
  card: ServerCard,
  warlord: ServerCard,
  context: Parameters<typeof canInclude>[1],
): Inclusion {
  // Squad members come with the warlord; other warlords' squads are refused by canInclude.
  const squad = warlord.warlord?.signatureSquad.find((e) => e.slug === card.slug)
  if (squad) {
    return {
      ok: false,
      code: 'card.signature',
      reason: `${card.name} is already in ${warlord.name}’s signature squad.`,
      maxCopies: 0,
      warnings: [],
    }
  }
  if (card.type === 'synapse' && !requiresSynapse(warlord)) {
    return {
      ok: false,
      code: 'synapse.not_allowed',
      reason: `Only Tyranids decks include a synapse unit (${card.name}).`,
      maxCopies: 0,
      warnings: [],
    }
  }
  return canInclude(card, context)
}
