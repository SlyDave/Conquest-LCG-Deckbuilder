import { rulings } from '../../../shared/api'
import { listRulingsIndex } from '../../services/rulings'
import { defineApiHandler } from '../../utils/api-handler'

export default defineApiHandler(rulings.listRulings, ({ db, query }) =>
  listRulingsIndex(db, query.kind),
)
