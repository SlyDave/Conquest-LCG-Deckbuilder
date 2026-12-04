import { community } from '../../../../shared/api'
import { editComment } from '../../../services/community'
import { defineApiHandler } from '../../../utils/api-handler'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(community.updateComment, async ({ event, db, params, body }) => {
  const user = await requireUser(event)
  return editComment(db, params.id, user, body.body)
})
