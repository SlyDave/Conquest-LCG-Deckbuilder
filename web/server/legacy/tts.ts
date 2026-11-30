import type { z } from 'zod'
import type { LegacyDeckNotFound, LegacyIridialDeck, LegacyTtsDeck } from '../../shared/api/legacy'
import type { TabletopRow } from '../services/deck-export'

/**
 * Adapters from the deck export service to the old site's response shapes. All knowledge
 * of the legacy wire format lives here; nothing upstream should bend to it.
 */

export const LEGACY_DECK_NOT_FOUND: z.infer<typeof LegacyDeckNotFound> = {
  message: 'DECK NOT FOUND',
  deck_content: '',
}

/** The old site named TTS objects after the card, minus characters TTS tripped over. */
export function legacyNickname(name: string): string {
  return name.replaceAll('"', '').replaceAll('Ω', 'Omega').replaceAll(':', '').replaceAll('é', 'e')
}

/** Rows → the parallel arrays the Tabletop Simulator add-on reads. */
export function toLegacyTtsResponse(rows: readonly TabletopRow[]): z.infer<typeof LegacyTtsDeck> {
  return {
    message: 'DECK FOUND',
    deck_content: rows.map((r) => legacyNickname(r.card.name)),
    front: rows.map((r) => r.tts.front),
    back: rows.map((r) => r.tts.back),
    card_id: rows.map((r) => r.tts.cardId),
    // The old site sent the lookup's value (a string) or -1 for an unknown card.
    deck_id: rows.map((r) => (r.known ? r.tts.deckId : -1)),
    height: rows.map((r) => r.tts.height),
    width: rows.map((r) => r.tts.width),
    amount: rows.map((r) => r.quantity),
    // Only the warlord and pledge rows carried a description (the warlord's starting values).
    desc: rows.map((r) => (r.role === 'card' ? '' : r.tts.desc)),
    hidden: rows.map((r) => r.tts.hidden),
    unique: rows.map((r) => r.tts.unique),
    set_aside: rows.map((r) => r.setAside),
    horizontal: rows.map((r) => r.horizontal),
  }
}

export function toLegacyIridialResponse(text: string): z.infer<typeof LegacyIridialDeck> {
  return { message: 'DECK FOUND', deck_content: text }
}
