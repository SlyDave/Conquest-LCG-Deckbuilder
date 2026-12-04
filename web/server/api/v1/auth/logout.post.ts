import { auth } from '../../../../shared/api'
import { defineApiHandler } from '../../../utils/api-handler'
import { endUserSession } from '../../../utils/session'

export default defineApiHandler(auth.logout, async ({ event }) => {
  await endUserSession(event)
  return undefined
})
