import { cards } from '../../../../shared/api'
import { searchCards } from '../../../services/cards'
import { defineApiHandler } from '../../../utils/api-handler'

export default defineApiHandler(cards.searchCards, ({ db, query }) => searchCards(db, query))
