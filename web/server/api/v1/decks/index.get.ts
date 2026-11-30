import { decks } from '../../../../shared/api'
import { listDecks } from '../../../services/deck-store'
import { defineApiHandler } from '../../../utils/api-handler'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(decks.searchDecks, async ({ event, db, query }) => {
  if (query.owner === 'me') {
    const user = await requireUser(event)
    return listDecks(db, { kind: 'owner', userId: user.id, includePrivate: true }, query)
  }
  return listDecks(db, { kind: 'published' }, query)
})
