import { decks } from '../../../../../shared/api'
import { copyDeck, requireVisibleDeck, toDeckResponse } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { RATE_LIMITS, enforceUserRateLimit } from '../../../../utils/rate-limit'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(decks.copyDeck, async ({ event, db, params }) => {
  const user = await requireUser(event)
  const source = requireVisibleDeck(db, params.key, user)
  enforceUserRateLimit(user.id, [RATE_LIMITS.deckCreate])
  return { deck: toDeckResponse(db, copyDeck(db, source, user), user) }
})
