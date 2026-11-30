import { community } from '../../../../../shared/api'
import { listComments } from '../../../../services/community'
import { requireVisibleDeck } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { getSessionUser } from '../../../../utils/session'

export default defineApiHandler(
  community.listDeckComments,
  async ({ event, db, params, query }) => {
    const deck = requireVisibleDeck(db, params.key, await getSessionUser(event))
    return listComments(db, { kind: 'deck', id: deck.id }, query)
  },
)
