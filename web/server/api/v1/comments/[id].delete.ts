import { community } from '../../../../shared/api'
import { removeComment } from '../../../services/community'
import { defineApiHandler } from '../../../utils/api-handler'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(community.deleteComment, async ({ event, db, params }) => {
  removeComment(db, params.id, await requireUser(event))
  return undefined
})
