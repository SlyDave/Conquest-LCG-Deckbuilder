import { decks } from '../../../../shared/api'
import { listDecks } from '../../../services/deck-store'
import { defineApiHandler } from '../../../utils/api-handler'

export default defineApiHandler(decks.searchDecks, ({ db, query }) =>
  listDecks(db, { kind: 'published' }, query),
)
