import { decks } from '../../../../../shared/api'
import { requireVisibleDeck, toDeckResponse } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { getSessionUser } from '../../../../utils/session'

export default defineApiHandler(decks.getDeck, async ({ event, db, params }) => {
  const viewer = await getSessionUser(event)
  const deck = requireVisibleDeck(db, params.key, viewer)
  return { deck: toDeckResponse(db, deck, viewer) }
})
