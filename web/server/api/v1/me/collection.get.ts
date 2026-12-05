import { collection } from '../../../../shared/api'
import { getCollection } from '../../../services/collection'
import { defineApiHandler } from '../../../utils/api-handler'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(collection.getMyCollection, async ({ event, db }) =>
  getCollection(db, (await requireUser(event)).id),
)
