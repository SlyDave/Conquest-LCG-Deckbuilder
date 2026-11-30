import { users } from '../../../../shared/api'
import { clearAvatar } from '../../../services/avatars'
import { defineApiHandler } from '../../../utils/api-handler'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(users.deleteAvatar, async ({ event, db }) => {
  const user = await requireUser(event)
  await clearAvatar(db, user.id)
  return undefined
})
