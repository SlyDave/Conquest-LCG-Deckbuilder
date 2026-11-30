import { auth } from '../../../../shared/api'
import { changePassword, loadAuthUser } from '../../../services/auth'
import { defineApiHandler } from '../../../utils/api-handler'
import { problems } from '../../../utils/problem'
import { RATE_LIMITS, enforceRateLimit } from '../../../utils/rate-limit'
import { requireUser, startUserSession } from '../../../utils/session'

export default defineApiHandler(auth.changePassword, async ({ event, db, body }) => {
  const session = await requireUser(event)
  // Counts against the sign-in bucket: both are password guesses.
  enforceRateLimit(event, RATE_LIMITS.login)
  await changePassword(db, session, body)
  const user = loadAuthUser(db, session.id)
  if (!user) throw problems.unauthenticated()
  // A fresh session id, so a cookie captured before the change stops being the current one.
  await startUserSession(event, user)
  return undefined
})
