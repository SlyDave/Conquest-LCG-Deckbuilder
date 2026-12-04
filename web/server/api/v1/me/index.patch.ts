import { users } from '../../../../shared/api'
import { updateProfile } from '../../../services/users'
import { defineApiHandler } from '../../../utils/api-handler'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(users.updateMe, async ({ event, db, body }) =>
  updateProfile(db, await requireUser(event), body),
)
