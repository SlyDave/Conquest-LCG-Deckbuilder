import { community } from '../../../../../shared/api'
import { findCardId } from '../../../../services/cards'
import { ratingState } from '../../../../services/community'
import { defineApiHandler } from '../../../../utils/api-handler'
import { problems } from '../../../../utils/problem'
import { getSessionUser } from '../../../../utils/session'

export default defineApiHandler(community.getCardRating, async ({ event, db, params }) => {
  const id = findCardId(db, params.slug)
  if (!id) throw problems.notFound(`There is no card “${params.slug}”.`)
  const user = await getSessionUser(event)
  return ratingState(db, id, user?.id ?? null)
})
