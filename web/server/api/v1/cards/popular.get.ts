import { community } from '../../../../shared/api'
import { popularCards } from '../../../services/community'
import { defineApiHandler } from '../../../utils/api-handler'

export default defineApiHandler(community.listPopularCards, ({ db, query }) =>
  popularCards(db, query.days, query.limit),
)
