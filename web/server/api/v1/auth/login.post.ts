import { auth } from '../../../../shared/api'
import { verifyPasswordLogin } from '../../../services/auth'
import { defineApiHandler } from '../../../utils/api-handler'
import { problems } from '../../../utils/problem'
import { RATE_LIMITS, enforceRateLimit } from '../../../utils/rate-limit'
import { startUserSession } from '../../../utils/session'

export default defineApiHandler(auth.login, async ({ event, db, body }) => {
  enforceRateLimit(event, RATE_LIMITS.login)
  const user = await verifyPasswordLogin(db, body)
  if (!user) throw problems.invalidCredentials()
  await startUserSession(event, user)
  return { user }
})
