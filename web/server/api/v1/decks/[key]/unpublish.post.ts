import { decks } from '../../../../../shared/api'
import { requireOwnDeck, toDeckResponse, unpublishDeck } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(decks.unpublishDeck, async ({ event, db, params }) => {
  const user = await requireUser(event)
  const deck = unpublishDeck(db, requireOwnDeck(db, params.key, user))
  return { deck: toDeckResponse(db, deck, user) }
})
