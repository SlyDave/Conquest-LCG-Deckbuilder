import { decks } from '../../../../../shared/api'
import { deleteDeck, requireOwnDeck } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(decks.deleteDeck, async ({ event, db, params }) => {
  const user = await requireUser(event)
  deleteDeck(db, requireOwnDeck(db, params.key, user, { allowAdmin: true }))
  return undefined
})
