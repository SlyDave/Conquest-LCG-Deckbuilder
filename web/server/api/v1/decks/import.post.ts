import { decks } from '../../../../shared/api'
import { ImportError, assembleImport, parseDeckText } from '../../../services/deck-import'
import { getRulesData } from '../../../services/rules-data'
import { defineApiHandler } from '../../../utils/api-handler'
import { problems } from '../../../utils/problem'
import { RATE_LIMITS, enforceRateLimit } from '../../../utils/rate-limit'

export default defineApiHandler(decks.importDeck, ({ event, db, body }) => {
  enforceRateLimit(event, RATE_LIMITS.deckImport)
  try {
    return assembleImport(parseDeckText(body.format, body.text), getRulesData(db), body.deckFormat)
  } catch (error) {
    if (!(error instanceof ImportError)) throw error
    throw problems.validation(
      [{ location: 'body', path: 'text', message: error.message, code: 'unreadable_deck' }],
      error.message,
    )
  }
})
