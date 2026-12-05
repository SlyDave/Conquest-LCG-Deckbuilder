import { catalogue } from '../../../../shared/api'
import { listPacks } from '../../../services/catalogue'
import { defineApiHandler } from '../../../utils/api-handler'

export default defineApiHandler(catalogue.listPacks, ({ db }) => ({ items: listPacks(db) }))
