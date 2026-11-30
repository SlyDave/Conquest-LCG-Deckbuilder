import { community } from '../../../../shared/api'
import { recentComments } from '../../../services/community'
import { defineApiHandler } from '../../../utils/api-handler'

export default defineApiHandler(community.listRecentComments, ({ db, query }) =>
  recentComments(db, query),
)
