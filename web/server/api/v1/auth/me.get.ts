import { auth } from '../../../../shared/api'
import { loadAuthUser } from '../../../services/auth'
import { defineApiHandler } from '../../../utils/api-handler'
import { getSessionUser } from '../../../utils/session'

export default defineApiHandler(auth.me, async ({ event, db }) => {
  const session = await getSessionUser(event)
  // Profile details come from the database, so they are current; a deleted account reads as
  // signed out.
  return { user: session ? loadAuthUser(db, session.id) : null }
})
