import { collection } from '../../../../shared/api'
import { replaceCollection } from '../../../services/collection'
import { defineApiHandler } from '../../../utils/api-handler'
import { requireUser } from '../../../utils/session'

export default defineApiHandler(collection.updateMyCollection, async ({ event, db, body }) =>
  replaceCollection(db, (await requireUser(event)).id, body.packs),
)
