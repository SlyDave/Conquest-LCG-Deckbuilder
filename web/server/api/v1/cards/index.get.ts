import { cards } from '../../../../shared/api'
import { searchCards } from '../../../services/cards'
import { defineApiHandler } from '../../../utils/api-handler'
import { collectionOwner } from '../../../utils/session'

export default defineApiHandler(cards.searchCards, async ({ event, db, query }) =>
  searchCards(db, query, await collectionOwner(event, query.owned)),
)
