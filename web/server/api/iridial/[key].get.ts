import { legacy } from '../../../shared/api'
import { LEGACY_DECK_NOT_FOUND, toLegacyIridialResponse } from '../../legacy/tts'
import { toLegacyDeckText } from '../../services/deck-export'
import { findDeckByPublicKey } from '../../services/decks'
import { defineApiHandler } from '../../utils/api-handler'

export default defineApiHandler(legacy.iridialDeck, ({ db, params }) => {
  const deck = findDeckByPublicKey(db, params.key)
  if (!deck) return LEGACY_DECK_NOT_FOUND
  return toLegacyIridialResponse(toLegacyDeckText(deck))
})
