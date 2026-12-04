import { asc, eq, inArray } from 'drizzle-orm'
import type { CardType, DeckSection, Faction, Loyalty } from '../../shared/domain'
import type { Db } from '../db/client'
import { cardKeywords, cards, deckCards, decks, signatureSquads } from '../db/schema'

/** The card fields deck exports and rules need. */
export interface DeckCard {
  id: string
  slug: string
  name: string
  faction: Faction
  loyalty: Loyalty
  type: CardType
  isPledge: boolean
  keywords: string[]
}

export interface DeckEntry {
  card: DeckCard
  quantity: number
  section: DeckSection
}

/**
 * A deck as the export formats (and, later, the rules engine) see it: the warlord apart,
 * then every other card with its quantity and section.
 */
export interface NormalisedDeck {
  id: string
  publicKey: string
  name: string
  /** The warlord's faction. */
  faction: Faction
  allyFaction: Faction | null
  warlord: DeckCard
  entries: DeckEntry[]
}

/** Reads card rows (with keywords) by id. */
export function loadDeckCards(db: Db, ids: readonly string[]): Map<string, DeckCard> {
  const unique = [...new Set(ids)]
  const map = new Map<string, DeckCard>()
  if (unique.length === 0) return map
  const keywords = db
    .select()
    .from(cardKeywords)
    .where(inArray(cardKeywords.cardId, unique))
    .orderBy(asc(cardKeywords.keyword))
    .all()
  for (const card of db.select().from(cards).where(inArray(cards.id, unique)).all()) {
    map.set(card.id, {
      id: card.id,
      slug: card.slug,
      name: card.name,
      faction: card.faction,
      loyalty: card.loyalty,
      type: card.type,
      isPledge: card.isPledge,
      keywords: keywords.filter((k) => k.cardId === card.id).map((k) => k.keyword),
    })
  }
  return map
}

/**
 * Finds any deck (whatever its visibility: the key is the secret) by its public key.
 * When a deck stores no signature cards, its warlord's signature squad is filled in, since
 * every legal deck contains it.
 */
export function findDeckByPublicKey(db: Db, publicKey: string): NormalisedDeck | null {
  const deck = db.select().from(decks).where(eq(decks.publicKey, publicKey)).get()
  if (!deck) return null

  const rows = db
    .select({ cardId: deckCards.cardId, quantity: deckCards.quantity, section: deckCards.section })
    .from(deckCards)
    .where(eq(deckCards.deckId, deck.id))
    .all()
  // The pledge and synapse live in their own columns (older rows may still carry sections).
  for (const [cardId, section] of [
    [deck.pledgeCardId, 'pledge'],
    [deck.synapseCardId, 'synapse'],
  ] as const) {
    if (cardId && !rows.some((r) => r.section === section)) {
      rows.push({ cardId, quantity: 1, section })
    }
  }
  if (!rows.some((r) => r.section === 'signature')) {
    const squad = db
      .select({ cardId: signatureSquads.cardId, quantity: signatureSquads.quantity })
      .from(signatureSquads)
      .where(eq(signatureSquads.warlordId, deck.warlordId))
      .all()
    rows.push(...squad.map((m) => ({ ...m, section: 'signature' as const })))
  }

  const byId = loadDeckCards(db, [deck.warlordId, ...rows.map((r) => r.cardId)])
  const warlord = byId.get(deck.warlordId)
  if (!warlord) return null

  return {
    id: deck.id,
    publicKey: deck.publicKey,
    name: deck.name,
    faction: warlord.faction,
    allyFaction: deck.allyFaction,
    warlord,
    entries: rows
      .flatMap((r) => {
        const card = byId.get(r.cardId)
        return card ? [{ card, quantity: r.quantity, section: r.section }] : []
      })
      .sort((a, b) => a.card.name.localeCompare(b.card.name, 'en')),
  }
}
