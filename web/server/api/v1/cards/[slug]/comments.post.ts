import { community } from '../../../../../shared/api'
import { findCardId } from '../../../../services/cards'
import { addComment } from '../../../../services/community'
import { defineApiHandler } from '../../../../utils/api-handler'
import { problems } from '../../../../utils/problem'
import { RATE_LIMITS, enforceUserRateLimit } from '../../../../utils/rate-limit'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(
  community.createCardComment,
  async ({ event, db, params, body }) => {
    const user = await requireUser(event)
    const id = findCardId(db, params.slug)
    if (!id) throw problems.notFound(`There is no card “${params.slug}”.`)
    enforceUserRateLimit(user.id, [RATE_LIMITS.commentPerMinute, RATE_LIMITS.commentPerHour])
    return addComment(db, { kind: 'card', id }, user, body.body)
  },
)
