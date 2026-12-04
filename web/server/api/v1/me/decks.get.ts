import { decks } from '../../../../shared/api'
import { listDecks } from '../../../services/deck-store'
import { defineApiHandler } from '../../../utils/api-handler'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(decks.listMyDecks, async ({ event, db, query }) => {
  const user = await requireUser(event)
  return listDecks(db, { kind: 'owner', userId: user.id, includePrivate: true }, query)
})
