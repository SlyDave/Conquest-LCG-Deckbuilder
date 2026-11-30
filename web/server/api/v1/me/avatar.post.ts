import { users } from '../../../../shared/api'
import { readAvatarUpload, saveAvatar } from '../../../services/avatars'
import { defineApiHandler } from '../../../utils/api-handler'
import { RATE_LIMITS, enforceUserRateLimit } from '../../../utils/rate-limit'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(users.uploadAvatar, async ({ event, db }) => {
  const user = await requireUser(event)
  enforceUserRateLimit(user.id, [RATE_LIMITS.avatar])
  const bytes = await readAvatarUpload(event.req)
  return { avatar: await saveAvatar(db, user.id, bytes) }
})
