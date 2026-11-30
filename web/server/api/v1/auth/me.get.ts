import { auth } from '../../../../shared/api'
import { defineApiHandler } from '../../../utils/api-handler'
import { getSessionUser } from '../../../utils/session'

export default defineApiHandler(auth.me, async ({ event }) => ({
  user: await getSessionUser(event),
}))
