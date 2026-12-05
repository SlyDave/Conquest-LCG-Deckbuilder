import { decks } from '../../../../shared/api'
import { listLegalCards } from '../../../services/legal-cards'
import { defineApiHandler } from '../../../utils/api-handler'
import { collectionOwner } from '../../../utils/session'

export default defineApiHandler(decks.listLegalCards, async ({ event, db, query }) =>
  listLegalCards(db, query, await collectionOwner(event, query.owned)),
)
