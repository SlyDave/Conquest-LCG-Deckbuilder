import { decks } from '../../../../../shared/api'
import { requireOwnDeck, toDeckResponse, updateDeck } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(decks.updateDeck, async ({ event, db, params, body }) => {
  const user = await requireUser(event)
  const deck = updateDeck(db, requireOwnDeck(db, params.key, user), body)
  return { deck: toDeckResponse(db, deck, user) }
})
