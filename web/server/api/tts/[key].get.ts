import { legacy } from '../../../shared/api'
import { LEGACY_DECK_NOT_FOUND, toLegacyTtsResponse } from '../../legacy/tts'
import { toTabletopRows } from '../../services/deck-export'
import { findDeckByPublicKey } from '../../services/decks'
import { getTtsLookup } from '../../services/tts-lookup'
import { defineApiHandler } from '../../utils/api-handler'

export default defineApiHandler(legacy.ttsDeck, async ({ db, params }) => {
  const deck = findDeckByPublicKey(db, params.key)
  if (!deck) return LEGACY_DECK_NOT_FOUND
  return toLegacyTtsResponse(toTabletopRows(deck, await getTtsLookup()))
})
