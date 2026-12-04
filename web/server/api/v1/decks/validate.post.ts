import { decks } from '../../../../shared/api'
import { validateDeck } from '../../../../shared/rules'
import { getRulesData } from '../../../services/rules-data'
import { defineApiHandler } from '../../../utils/api-handler'

export default defineApiHandler(decks.validateDeckDraft, ({ db, body }) => {
  const data = getRulesData(db)
  return validateDeck(body, data.lookup, data.formats[body.format])
})
