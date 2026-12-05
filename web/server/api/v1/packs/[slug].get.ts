import { catalogue } from '../../../../shared/api'
import { getPackDetail } from '../../../services/catalogue'
import { defineApiHandler } from '../../../utils/api-handler'
import { problems } from '../../../utils/problem'

export default defineApiHandler(catalogue.getPack, ({ db, params }) => {
  const pack = getPackDetail(db, params.slug)
  if (!pack) throw problems.notFound(`There is no pack “${params.slug}”.`)
  return pack
})
