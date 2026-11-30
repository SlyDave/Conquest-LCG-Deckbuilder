import * as auth from './auth'
import * as cards from './cards'
import * as catalogue from './catalogue'
import type { ApiContract } from './contract'
import * as legacy from './legacy'
import * as meta from './meta'
import * as planets from './planets'
import * as users from './users'

export * from './common'
export * from './contract'
export * from './problem'
export * from './registry'
export { auth, cards, catalogue, legacy, meta, planets, users }

/** Every route the server exposes. The OpenAPI document and the drift tests read this list. */
export const contracts: readonly ApiContract[] = [
  meta.health,
  meta.openApiDocument,
  meta.apiReference,
  cards.searchCards,
  cards.getCard,
  cards.listCardFacets,
  planets.listPlanets,
  planets.getPlanet,
  catalogue.listPacks,
  catalogue.listCycles,
  catalogue.listFormats,
  catalogue.getFormat,
  auth.register,
  auth.login,
  auth.logout,
  auth.me,
  users.getUser,
  legacy.ttsWelcome,
  legacy.ttsDeck,
  legacy.iridialDeck,
]

/** OpenAPI tag descriptions, in display order. */
export const API_TAGS = [
  { name: 'Cards', description: 'Card search and details.' },
  { name: 'Planets', description: 'Planet cards.' },
  { name: 'Catalogue', description: 'Packs, cycles and formats (ban lists).' },
  { name: 'Auth', description: 'Accounts and the session cookie.' },
  { name: 'Users', description: 'Public profiles.' },
  {
    name: 'Legacy',
    description:
      'The old site’s endpoints, kept unchanged for the Tabletop Simulator add-on and Iridial. Not versioned; do not build on them.',
  },
  { name: 'Meta', description: 'Health and API description.' },
] as const
