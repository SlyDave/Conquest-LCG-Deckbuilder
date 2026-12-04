import { planets } from '../../../../shared/api'
import { listPlanets } from '../../../services/planets'
import { defineApiHandler } from '../../../utils/api-handler'

export default defineApiHandler(planets.listPlanets, ({ db, query }) => ({
  items: listPlanets(db, query),
}))
