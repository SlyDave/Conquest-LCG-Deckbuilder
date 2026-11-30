import { users } from '../../../../shared/api'
import { getPublicProfile } from '../../../services/users'
import { defineApiHandler } from '../../../utils/api-handler'
import { problems } from '../../../utils/problem'

export default defineApiHandler(users.getUser, ({ db, params }) => {
  const profile = getPublicProfile(db, params.username)
  if (!profile) throw problems.notFound(`There is no user “${params.username}”.`)
  return profile
})
