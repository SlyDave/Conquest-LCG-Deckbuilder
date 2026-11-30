import { auth } from '../../../../shared/api'
import { registerWithPassword } from '../../../services/auth'
import { defineApiHandler } from '../../../utils/api-handler'
import { RATE_LIMITS, enforceRateLimit } from '../../../utils/rate-limit'
import { startUserSession } from '../../../utils/session'

export default defineApiHandler(auth.register, async ({ event, db, body }) => {
  enforceRateLimit(event, RATE_LIMITS.register)
  const user = await registerWithPassword(db, body)
  await startUserSession(event, user)
  return { user }
})
