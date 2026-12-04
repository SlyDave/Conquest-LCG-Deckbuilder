import { planets } from '../../../../shared/api'
import { getPlanetDetail } from '../../../services/planets'
import { defineApiHandler } from '../../../utils/api-handler'
import { problems } from '../../../utils/problem'

export default defineApiHandler(planets.getPlanet, ({ db, params }) => {
  const planet = getPlanetDetail(db, params.slug)
  if (!planet) throw problems.notFound(`There is no planet “${params.slug}”.`)
  return planet
})
