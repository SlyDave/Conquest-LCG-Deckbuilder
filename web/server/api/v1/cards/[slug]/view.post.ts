import { community } from '../../../../../shared/api'
import { findCardId } from '../../../../services/cards'
import { recordView } from '../../../../services/community'
import { defineApiHandler } from '../../../../utils/api-handler'
import { problems } from '../../../../utils/problem'
import { RATE_LIMITS, clientAddress, rateLimiter } from '../../../../utils/rate-limit'

export default defineApiHandler(community.recordCardView, ({ event, db, params }) => {
  const id = findCardId(db, params.slug)
  if (!id) throw problems.notFound(`There is no card “${params.slug}”.`)
  // Repeat views within the hour succeed quietly without counting.
  if (rateLimiter.hit(RATE_LIMITS.cardView, `${clientAddress(event)}|${id}`).allowed) {
    recordView(db, id)
  }
  return undefined
})
