import { decks } from '../../../../../shared/api'
import { deckStats, requireVisibleDeck } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { getSessionUser } from '../../../../utils/session'

export default defineApiHandler(decks.getDeckStats, async ({ event, db, params }) =>
  deckStats(db, requireVisibleDeck(db, params.key, await getSessionUser(event))),
)
