import { decks } from '../../../../../shared/api'
import { publishDeck, requireOwnDeck, toDeckResponse } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(decks.publishDeck, async ({ event, db, params }) => {
  const user = await requireUser(event)
  const deck = publishDeck(db, requireOwnDeck(db, params.key, user))
  return { deck: toDeckResponse(db, deck, user) }
})
