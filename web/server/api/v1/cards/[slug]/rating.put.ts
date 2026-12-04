import { community } from '../../../../../shared/api'
import { findCardId } from '../../../../services/cards'
import { setRating } from '../../../../services/community'
import { defineApiHandler } from '../../../../utils/api-handler'
import { problems } from '../../../../utils/problem'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(community.rateCard, async ({ event, db, params, body }) => {
  const user = await requireUser(event)
  const id = findCardId(db, params.slug)
  if (!id) throw problems.notFound(`There is no card “${params.slug}”.`)
  return setRating(db, id, user.id, body.stars)
})
