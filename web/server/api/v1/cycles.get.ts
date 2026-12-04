import { catalogue } from '../../../shared/api'
import { listCycles } from '../../services/catalogue'
import { defineApiHandler } from '../../utils/api-handler'

export default defineApiHandler(catalogue.listCycles, ({ db }) => ({ items: listCycles(db) }))
