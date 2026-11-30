import { decks } from '../../../../../shared/api'
import { listDecks } from '../../../../services/deck-store'
import { findUserByUsername } from '../../../../services/users'
import { defineApiHandler } from '../../../../utils/api-handler'
import { problems } from '../../../../utils/problem'
import { getSessionUser } from '../../../../utils/session'

export default defineApiHandler(decks.listUserDecks, async ({ event, db, params, query }) => {
  const user = findUserByUsername(db, params.username)
  if (!user) throw problems.notFound(`There is no user “${params.username}”.`)
  const viewer = await getSessionUser(event)
  return listDecks(
    db,
    { kind: 'owner', userId: user.id, includePrivate: viewer?.id === user.id },
    query,
  )
})
