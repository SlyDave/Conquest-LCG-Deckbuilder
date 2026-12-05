import * as auth from './auth'
import * as cards from './cards'
import * as catalogue from './catalogue'
import * as collection from './collection'
import * as community from './community'
import type { ApiContract } from './contract'
import * as decks from './decks'
import * as legacy from './legacy'
import * as meta from './meta'
import * as planets from './planets'
import * as rulings from './rulings'
import * as users from './users'

export * from './common'
export * from './contract'
export * from './problem'
export * from './registry'
export {
  auth,
  cards,
  catalogue,
  collection,
  community,
  decks,
  legacy,
  meta,
  planets,
  rulings,
  users,
}

/** Every route the server exposes. The OpenAPI document and the drift tests read this list. */
export const contracts: readonly ApiContract[] = [
  meta.health,
  meta.openApiDocument,
  meta.apiReference,
  cards.searchCards,
  cards.getCard,
  cards.listCardFacets,
  rulings.listRulings,
  planets.listPlanets,
  planets.getPlanet,
  catalogue.listPacks,
  catalogue.getPack,
  catalogue.listCycles,
  catalogue.listFormats,
  catalogue.getFormat,
  auth.register,
  auth.login,
  auth.logout,
  auth.me,
  auth.changePassword,
  users.getUser,
  users.updateMe,
  users.uploadAvatar,
  users.deleteAvatar,
  collection.getMyCollection,
  collection.updateMyCollection,
  decks.createDeck,
  decks.getDeck,
  decks.updateDeck,
  decks.deleteDeck,
  decks.copyDeck,
  decks.publishDeck,
  decks.unpublishDeck,
  decks.validateDeckDraft,
  decks.likeDeck,
  decks.unlikeDeck,
  decks.searchDecks,
  decks.listUserDecks,
  decks.listMyDecks,
  decks.listLikedDecks,
  decks.importDeck,
  decks.exportDeck,
  decks.getDeckStats,
  decks.listLegalCards,
  community.listCardComments,
  community.createCardComment,
  community.listDeckComments,
  community.createDeckComment,
  community.updateComment,
  community.deleteComment,
  community.listRecentComments,
  community.getCardRating,
  community.rateCard,
  community.unrateCard,
  community.recordCardView,
  community.listPopularCards,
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
  { name: 'Decks', description: 'Deck building, validation, import and export, and search.' },
  {
    name: 'Community',
    description: 'Comments, card ratings and view counts.',
  },
  {
    name: 'Users',
    description: 'Profiles, your own account settings and your card collection.',
  },
  {
    name: 'Legacy',
    description:
      'The old site’s endpoints, kept unchanged for the Tabletop Simulator add-on and Iridial. Not versioned; do not build on them.',
  },
  { name: 'Meta', description: 'Health and API description.' },
] as const
