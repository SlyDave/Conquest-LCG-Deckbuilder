import { decks } from '../../../../../shared/api'
import { requireVisibleDeck, setLike } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { problems } from '../../../../utils/problem'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(decks.unlikeDeck, async ({ event, db, params }) => {
  const user = await requireUser(event)
  const deck = requireVisibleDeck(db, params.key, user)
  if (deck.visibility !== 'published') throw problems.notFound('Only published decks can be liked.')
  return setLike(db, deck, user, false)
})
