/**
 * Editorial copy for the formats pages. The API supplies each format's settings and ban list;
 * this adds the explanation a new player needs.
 */
export interface FormatGuide {
  slug: string
  /** One-line pitch for the index cards. */
  tagline: string
  icon: string
  /** Paragraphs for the detail page. */
  body: string[]
  /** Short "at a glance" facts. */
  facts: { label: string; value: string }[]
  /** How the deck builder treats banned cards in this format. */
  banNote: string | null
}

export const FORMAT_GUIDES: Record<string, FormatGuide> = {
  ffg: {
    slug: 'ffg',
    tagline: 'The game as Fantasy Flight Games left it: official packs only.',
    icon: 'i-fas-landmark',
    body: [
      'FFG is the format the game was played in while Fantasy Flight Games published it, from the Core Set in 2014 to the final Death World cycle in 2016. Only cards from the official packs are legal.',
      'There are no bans and no errata: every card is played exactly as printed. It is the natural choice for “retro” events and for anyone who owns only the official product.',
    ],
    facts: [
      { label: 'Card pool', value: 'Official FFG packs' },
      { label: 'Ban list', value: 'None' },
      { label: 'Errata', value: 'None: cards as printed' },
    ],
    banNote: null,
  },
  apoka: {
    slug: 'apoka',
    tagline: 'The community standard: every FFG and Apoka card, with a short ban list.',
    icon: 'i-fas-scale-balanced',
    body: [
      'Apoka is the format most of the community plays today. It allows every official card and every card from Apoka’s fan-made expansions, applies the latest errata, and has a short ban list.',
      'The ban list is part of the game itself: Apoka’s “Cycle” cards First Dawn, Last Dawn and Virgin Dusk name the cards that cannot be played. That is why the deck builder shows a banned card as a warning, not an error. A banned card may stay in your deck, but you cannot play it.',
    ],
    facts: [
      { label: 'Card pool', value: 'All FFG and Apoka cards' },
      { label: 'Ban list', value: 'Applies (warnings in the builder)' },
      { label: 'Errata', value: 'Latest Apoka errata' },
    ],
    banNote:
      'Banned cards may be put in a deck but cannot be played. The deck builder flags them with a warning.',
  },
  'anything-goes': {
    slug: 'anything-goes',
    tagline: 'Casual kitchen-table play: every card, bans and errata optional.',
    icon: 'i-fas-dice',
    body: [
      'Anything Goes is the most relaxed format. Every FFG and Apoka card is legal, and the ban list and errata are optional: agree with your opponent which, if any, you will use.',
      'Deck-construction rules still apply (warlord and signature squad, at least 50 cards, up to three copies of a card, one allied faction), so decks stay recognisable.',
    ],
    facts: [
      { label: 'Card pool', value: 'Everything' },
      { label: 'Ban list', value: 'Optional' },
      { label: 'Errata', value: 'Optional' },
    ],
    banNote: null,
  },
}

/** Who Apoka are, for the formats index. */
export const ABOUT_APOKA = [
  'When Fantasy Flight Games’ licence for Warhammer 40,000 card games ended in 2016, Conquest stopped at the Death World cycle. A group of players, the Apoka team, carried on: they design, playtest and publish new cycles of fan-made cards, maintain errata and a ban list, and run the format most people play today.',
  'Apoka cards are free, unofficial and not endorsed by Fantasy Flight Games or Games Workshop.',
]

/** Short values for the format parameters readout. */
export const ERRATA_LABELS: Record<string, string> = {
  none: 'As printed',
  latest: 'Latest',
  optional: 'Optional',
}

export const BAN_MODE_LABELS: Record<string, string> = {
  warn: 'Warning',
  error: 'Enforced',
  ignore: 'None',
}
