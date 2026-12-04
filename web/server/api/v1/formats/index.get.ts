import { catalogue } from '../../../../shared/api'
import { listFormats } from '../../../services/catalogue'
import { defineApiHandler } from '../../../utils/api-handler'

export default defineApiHandler(catalogue.listFormats, ({ db }) => ({ items: listFormats(db) }))
