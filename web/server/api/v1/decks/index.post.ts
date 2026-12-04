import { decks } from '../../../../shared/api'
import { createDeck, toDeckResponse } from '../../../services/deck-store'
import { defineApiHandler } from '../../../utils/api-handler'
import { RATE_LIMITS, enforceUserRateLimit } from '../../../utils/rate-limit'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(decks.createDeck, async ({ event, db, body }) => {
  const user = await requireUser(event)
  enforceUserRateLimit(user.id, [RATE_LIMITS.deckCreate])
  const deck = createDeck(db, user, body)
  return { deck: toDeckResponse(db, deck, user) }
})
