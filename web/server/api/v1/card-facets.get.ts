import { cards } from '../../../shared/api'
import { listCardFacets } from '../../services/cards'
import { defineApiHandler } from '../../utils/api-handler'
import { collectionOwner } from '../../utils/session'

export default defineApiHandler(cards.listCardFacets, async ({ event, db, query }) =>
  listCardFacets(db, query, await collectionOwner(event, query.owned)),
)
