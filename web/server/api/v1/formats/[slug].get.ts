import { catalogue } from '../../../../shared/api'
import { getFormatDetail } from '../../../services/catalogue'
import { defineApiHandler } from '../../../utils/api-handler'
import { problems } from '../../../utils/problem'

export default defineApiHandler(catalogue.getFormat, ({ db, params }) => {
  const format = getFormatDetail(db, params.slug)
  if (!format) throw problems.notFound(`There is no format “${params.slug}”.`)
  return format
})
