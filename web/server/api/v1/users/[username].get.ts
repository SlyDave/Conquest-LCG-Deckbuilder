import { users } from '../../../../shared/api'
import { getPublicProfile } from '../../../services/users'
import { defineApiHandler } from '../../../utils/api-handler'
import { problems } from '../../../utils/problem'
import { getSessionUser } from '../../../utils/session'

export default defineApiHandler(users.getUser, async ({ event, db, params }) => {
  const profile = getPublicProfile(db, params.username, await getSessionUser(event))
  if (!profile) throw problems.notFound(`There is no user “${params.username}”.`)
  return profile
})
