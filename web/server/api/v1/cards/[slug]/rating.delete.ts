import { community } from '../../../../../shared/api'
import { findCardId } from '../../../../services/cards'
import { setRating } from '../../../../services/community'
import { defineApiHandler } from '../../../../utils/api-handler'
import { problems } from '../../../../utils/problem'
import { requireUser } from '../../../../utils/session'

export default defineApiHandler(community.unrateCard, async ({ event, db, params }) => {
  const user = await requireUser(event)
  const id = findCardId(db, params.slug)
  if (!id) throw problems.notFound(`There is no card “${params.slug}”.`)
  return setRating(db, id, user.id, null)
})
