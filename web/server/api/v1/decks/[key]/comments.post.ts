import { community } from '../../../../../shared/api'
import { addComment, assertCanCommentOnDeck } from '../../../../services/community'
import { requireVisibleDeck } from '../../../../services/deck-store'
import { defineApiHandler } from '../../../../utils/api-handler'
import { RATE_LIMITS, enforceUserRateLimit } from '../../../../utils/rate-limit'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(
  community.createDeckComment,
  async ({ event, db, params, body }) => {
    const user = await requireUser(event)
    const deck = requireVisibleDeck(db, params.key, user)
    assertCanCommentOnDeck(deck, user)
    enforceUserRateLimit(user.id, [RATE_LIMITS.commentPerMinute, RATE_LIMITS.commentPerHour])
    return addComment(db, { kind: 'deck', id: deck.id }, user, body.body)
  },
)
