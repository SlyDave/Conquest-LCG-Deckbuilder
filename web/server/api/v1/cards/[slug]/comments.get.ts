import { community } from '../../../../../shared/api'
import { findCardId } from '../../../../services/cards'
import { listComments } from '../../../../services/community'
import { defineApiHandler } from '../../../../utils/api-handler'
import { problems } from '../../../../utils/problem'

export default defineApiHandler(community.listCardComments, ({ db, params, query }) => {
  const id = findCardId(db, params.slug)
  if (!id) throw problems.notFound(`There is no card “${params.slug}”.`)
  return listComments(db, { kind: 'card', id }, query)
})
