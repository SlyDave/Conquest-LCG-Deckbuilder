import { decks } from '../../../../shared/api'
import { listLegalCards } from '../../../services/legal-cards'
import { defineApiHandler } from '../../../utils/api-handler'

export default defineApiHandler(decks.listLegalCards, ({ db, query }) => listLegalCards(db, query))
