import { decks } from '../../../../../shared/api'
import { toLegacyDeckText, toOctgnText, toTtsSave } from '../../../../services/deck-export'
import { requireVisibleDeck } from '../../../../services/deck-store'
import { findDeckByPublicKey } from '../../../../services/decks'
import { getTtsLookup } from '../../../../services/tts-lookup'
import { defineApiHandler } from '../../../../utils/api-handler'
import { problems } from '../../../../utils/problem'
import { getSessionUser } from '../../../../utils/session'

/** A file name from the deck name: letters, digits and hyphens only. */
const fileStem = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'deck'

export default defineApiHandler(decks.exportDeck, async ({ event, db, params, query }) => {
  const row = requireVisibleDeck(db, params.key, await getSessionUser(event))
  const deck = findDeckByPublicKey(db, row.publicKey)
  if (!deck) throw problems.notFound(`There is no deck “${params.key}”.`)
  const stem = fileStem(deck.name)
  switch (query.format) {
    case 'text':
      return {
        format: query.format,
        fileName: `${stem}.txt`,
        mediaType: 'text/plain; charset=utf-8',
        content: toLegacyDeckText(deck),
      }
    case 'octgn':
      return {
        format: query.format,
        fileName: `${stem}-octgn.txt`,
        mediaType: 'text/plain; charset=utf-8',
        content: toOctgnText(deck),
      }
    case 'tts-json':
      return {
        format: query.format,
        fileName: `${stem}.json`,
        mediaType: 'application/json',
        content: JSON.stringify(toTtsSave(deck, await getTtsLookup()), null, 2),
      }
  }
})
