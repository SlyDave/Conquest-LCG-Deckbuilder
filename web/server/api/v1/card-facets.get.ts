import { cards } from '../../../shared/api'
import { listCardFacets } from '../../services/cards'
import { defineApiHandler } from '../../utils/api-handler'

export default defineApiHandler(cards.listCardFacets, ({ db, query }) => listCardFacets(db, query))
