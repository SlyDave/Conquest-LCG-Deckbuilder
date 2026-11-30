import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '../../../server/db/client'
import {
  CardResolver,
  LEGACY_ALIASES,
  nameKey,
  parseCardList,
  parseConquestDbText,
} from '../../../server/services/deck-import'
import { getRulesData } from '../../../server/services/rules-data'
import { rateLimiter } from '../../../server/utils/rate-limit'
import { ApiClient, createSeededDb, fillDeck, signedInClient } from './harness'

let db: Db
let api: ApiClient
let resolver: CardResolver

const SEPARATOR = '-'.repeat(70)

beforeAll(async () => {
  db = await createSeededDb()
  api = new ApiClient(db)
  resolver = new CardResolver(getRulesData(db).cards)
})
beforeEach(() => rateLimiter.reset())

const importDeck = (format: string, text: string) =>
  api.post('/api/v1/decks/import', { format, text })

const sorted = (lines: { slug: string; quantity: number }[]) =>
  [...lines].sort((a, b) => a.slug.localeCompare(b.slug))

describe('card name resolution', () => {
  it('resolves exact names, normalised names, slugs and old card codes', () => {
    const slug = (name: string) => resolver.resolve(name)?.slug
    expect(slug('Repent!')).toBe('repent')
    expect(slug('The Siege Masters')).toBe('the-siege-masters')
    expect(slug('Evangelizing Ships')).toBe('evangelizing-ships')
    expect(slug('Fanatical Sister Repentia')).toBe('fanatical-sister-repentia')
    expect(slug('"Old One Eye"')).toBe('old-one-eye')
    expect(slug('Old One Eye')).toBe('old-one-eye')
    expect(slug('Subject Omega-X62113')).toBe('subject-omega-x62113')
    expect(slug('Ulthwe Spirit Stone ')).toBe('ulthwe-spirit-stone')
    expect(slug('Prey On The Weak')).toBe('prey-on-the-weak')
    expect(slug('Captain_Cato_Sicarius')).toBe('captain-cato-sicarius')
    expect(slug('Doom (Core Set)')).toBe('doom')
    expect(slug('Doom (Errata)')).toBe('doom')
    expect(slug('captain-cato-sicarius')).toBe('captain-cato-sicarius')
    expect(slug('No Such Card')).toBeUndefined()
  })

  it('fixes the old misspellings as whole names only', () => {
    const slug = (name: string) => resolver.resolve(name)?.slug
    expect(slug('Repent')).toBe('repent')
    expect(slug('Siege Masters')).toBe('the-siege-masters')
    expect(slug('Evangelizing Ship')).toBe('evangelizing-ships')
    expect(slug('Captain Cato Sigcarius')).toBe('captain-cato-sicarius')
    expect(slug('Big Mek Kagdrak Warlord Cards')).toBe('big-mek-kagdrak')
  })

  it('points every alias at a real card', () => {
    for (const [wrong, right] of Object.entries(LEGACY_ALIASES)) {
      expect(resolver.resolve(right), right).toBeDefined()
      expect(resolver.resolve(wrong)?.slug, wrong).toBe(resolver.resolve(right)?.slug)
      expect(nameKey(wrong), wrong).not.toBe(nameKey(right))
    }
  })
})

describe('ConquestDB text', () => {
  const varn = [
    'Siege of Vamii',
    SEPARATOR,
    'Chapter Champion Varn',
    'Space Marines (Astra Militarum)',
    SEPARATOR,
    'Signature Squad',
    '',
    '3x 3rd Company Tactical Squad',
    '1x Citadel of Vamii',
    '1x Fortress of Mangeras',
    '1x Memories of Fallen Comrades',
    '2x The Siege Masters',
    SEPARATOR,
    'Army',
    '',
    '3x 10th Company Scout',
    '3x Fanatical Sister Repentia',
    SEPARATOR,
    'Support',
    '',
    SEPARATOR,
    'Synapse',
    '',
    SEPARATOR,
    'Attachment',
    '',
    SEPARATOR,
    'Event',
    '',
    '3x Repent!',
    '12x Drop Pod Assault',
    SEPARATOR,
    'Planet',
    '',
  ].join('\n')

  it('parses the blocks, including two-digit counts', () => {
    const parsed = parseConquestDbText(varn)
    expect(parsed).toMatchObject({
      name: 'Siege of Vamii',
      warlord: 'Chapter Champion Varn',
      factionLine: 'Space Marines (Astra Militarum)',
      pledge: null,
    })
    expect(parsed.lines).toContainEqual({ name: 'Drop Pod Assault', quantity: 12 })
  })

  it('imports without corrupting “Repent!”, “The Siege Masters” or “Fanatical Sister Repentia”', async () => {
    const res = await importDeck('conquestdb', varn)
    expect(res.status).toBe(200)
    expect(res.body.unresolved).toEqual([])
    expect(res.body.deck).toMatchObject({
      name: 'Siege of Vamii',
      warlord: 'chapter-champion-varn',
      allyFaction: 'astra-militarum',
      format: 'apoka',
    })
    expect(sorted(res.body.deck.cards)).toEqual([
      { slug: '10th-company-scout', quantity: 3 },
      { slug: 'drop-pod-assault', quantity: 12 },
      { slug: 'fanatical-sister-repentia', quantity: 3 },
      { slug: 'repent', quantity: 3 },
    ])
    // The squad (with The Siege Masters) comes from the warlord, not the list.
    expect(res.body.validation.counts.signature).toBe(8)
    expect(res.body.validation.errors.map((e: { code: string }) => e.code)).toContain(
      'card.too_many_copies',
    )
  })

  it('round-trips a saved deck through the text export', async () => {
    const owner = await signedInClient(db, 'Exporter')
    const cards = await fillDeck(api, 'captain-cato-sicarius', { ally: 'astra-militarum' })
    const created = await owner.post('/api/v1/decks', {
      name: 'Round Trip',
      warlord: 'captain-cato-sicarius',
      allyFaction: 'astra-militarum',
      pledge: 'gladius-strike-force',
      cards,
    })
    const key = created.body.deck.key
    const text = (await owner.get(`/api/v1/decks/${key}/export?format=text`)).body.content
    const res = await importDeck('conquestdb', text)
    expect(res.body.unresolved).toEqual([])
    expect(res.body.deck).toMatchObject({
      name: 'Round Trip',
      warlord: 'captain-cato-sicarius',
      allyFaction: 'astra-militarum',
      pledge: 'gladius-strike-force',
      synapse: null,
    })
    expect(sorted(res.body.deck.cards)).toEqual(sorted(cards))
    expect(res.body.validation.valid).toBe(true)

    // TTS JSON and OCTGN exports read back the same way.
    for (const [exportFormat, importFormat] of [
      ['tts-json', 'tts'],
      ['octgn', 'octgn'],
    ]) {
      const exported = (await owner.get(`/api/v1/decks/${key}/export?format=${exportFormat}`)).body
        .content
      const back = await importDeck(importFormat!, exported)
      expect(back.body.unresolved, exportFormat).toEqual([])
      expect(back.body.deck.warlord).toBe('captain-cato-sicarius')
      expect(back.body.deck.pledge).toBe('gladius-strike-force')
      expect(sorted(back.body.deck.cards), exportFormat).toEqual(sorted(cards))
    }
  })

  it('rejects text that is not a deck list', async () => {
    const res = await importDeck('conquestdb', 'hello')
    expect(res.status).toBe(400)
    expect(res.body.errors[0]).toMatchObject({ path: 'text', code: 'unreadable_deck' })
  })
})

describe('CardgameDB lists', () => {
  it('reads the synapse from the list instead of inventing Stalking Lictor (decision 6)', async () => {
    const text = [
      'Hungry Hungry Hive',
      '',
      'Warlord: "Old One Eye" (The Great Devourer)',
      '',
      'Synapse Unit (1):',
      '1x Praetorian Shadow (Gift of the Ethereals)',
      '',
      'Army Units (6):',
      '3x Adamant Hive Guard (The Final Gambit)',
      '3x Burrowing Trygon (The Final Gambit)',
      '',
      'Events (3):',
      '3x Consumption (The Great Devourer)',
    ].join('\n')
    const res = await importDeck('cardgamedb', text)
    expect(res.status).toBe(200)
    expect(res.body.unresolved).toEqual([])
    expect(res.body.deck).toMatchObject({
      name: 'Hungry Hungry Hive',
      warlord: 'old-one-eye',
      synapse: 'praetorian-shadow',
      allyFaction: null,
    })
    expect(res.body.deck.cards).toHaveLength(3)
  })

  it('flags a Tyranid list with no synapse', async () => {
    const res = await importDeck('cardgamedb', '1x "The Swarmlord"\n3x Burrowing Trygon')
    expect(res.body.deck.synapse).toBeNull()
    expect(res.body.notes.join(' ')).toMatch(/synapse/)
    expect(res.body.validation.errors.map((e: { code: string }) => e.code)).toContain(
      'synapse.missing',
    )
  })

  it('infers Farseer Tadheris’s ally as Space Marines, not a wheel neighbour (decision 9)', async () => {
    const res = await importDeck(
      'cardgamedb',
      ['1x Farseer Tadheris', '3x Biel-Tan Guardians', '2x 10th Company Scout'].join('\n'),
    )
    expect(res.body.deck.allyFaction).toBe('space-marines')
  })

  it('moves a pledge listed under Support into the pledge slot (decision 4)', async () => {
    const parsed = parseCardList('1x Captain Cato Sicarius\nSupport (1):\n1x Gladius Strike Force')
    expect(parsed.warlord).toBeNull()
    const res = await importDeck(
      'cardgamedb',
      '1x Captain Cato Sicarius\nSupport (1):\n1x Gladius Strike Force\n3x Drop Pod Assault',
    )
    expect(res.body.deck.pledge).toBe('gladius-strike-force')
    expect(res.body.deck.cards).toEqual([{ slug: 'drop-pod-assault', quantity: 3 }])
  })

  it('reports names it cannot find', async () => {
    const res = await importDeck('cardgamedb', '1x Captain Cato Sicarius\n2x Imaginary Card')
    expect(res.body.unresolved).toEqual([{ name: 'Imaginary Card', quantity: 2 }])
    expect(res.body.deck.cards).toEqual([])
  })
})

describe('OCTGN', () => {
  it('reads the clipboard list, without the old blind replacements', async () => {
    const text = [
      'Warhammer 40K Conquest LCG',
      'Warlord',
      '1x Saint Celestine',
      'Armies',
      '3x Evangelizing Ships',
      '2x Fanatical Sister Repentia',
      'Supports',
      '1x Holy Crusade',
      'Events',
      '2x Repent!',
    ].join('\n')
    const res = await importDeck('octgn', text)
    expect(res.status).toBe(200)
    expect(res.body.unresolved).toEqual([])
    expect(res.body.deck).toMatchObject({ warlord: 'saint-celestine', pledge: 'holy-crusade' })
    expect(sorted(res.body.deck.cards)).toEqual([
      { slug: 'evangelizing-ships', quantity: 3 },
      { slug: 'fanatical-sister-repentia', quantity: 2 },
      { slug: 'repent', quantity: 2 },
    ])
  })

  it('reads an .o8d XML deck', async () => {
    const xml = `<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<deck game="af04f855-58c4-4db3-a191-45fe33381679">
  <section name="Warlord" shared="False">
    <card qty="1" id="b3f2-1">Chapter Champion Varn</card>
  </section>
  <section name="Army" shared="False">
    <card qty="3" id="b3f2-2">3rd Company Tactical Squad</card>
    <card qty="2" id="b3f2-3">10th Company Scout</card>
  </section>
  <section name="Event" shared="False">
    <card qty="2" id="b3f2-4">The Siege Masters</card>
    <card qty="1" id="b3f2-5">Repent!</card>
    <card qty="1" id="b3f2-6">Da &apos;Eavy</card>
  </section>
</deck>`
    const res = await importDeck('octgn', xml)
    expect(res.body.deck.warlord).toBe('chapter-champion-varn')
    expect(res.body.unresolved).toEqual([])
    expect(sorted(res.body.deck.cards)).toEqual([
      { slug: '10th-company-scout', quantity: 2 },
      { slug: 'da-eavy', quantity: 1 },
      { slug: 'repent', quantity: 1 },
    ])
  })
})

describe('Tabletop Simulator JSON', () => {
  const card = (Nickname: string) => ({ Name: 'CardCustom', Nickname })

  it('reads loose warlord, pledge and synapse cards and the cards in a deck', async () => {
    const save = {
      ObjectStates: [
        card('Subject Omega-X62113'),
        card('Hive Fleet Leviathan'),
        card('Praetorian Shadow'),
        card('Termagant'),
        {
          Name: 'DeckCustom',
          Nickname: 'Omega Swarm',
          ContainedObjects: [
            ...Array.from({ length: 4 }, () => card('Invasive Genestealers')),
            card('Burrowing Trygon'),
            card('Burrowing Trygon'),
            card('Strangleweb Termagants'),
            card('Consumption (Errata)'),
          ],
        },
      ],
    }
    const res = await importDeck('tts', JSON.stringify(save))
    expect(res.status).toBe(200)
    expect(res.body.unresolved).toEqual([])
    expect(res.body.deck).toMatchObject({
      name: 'Omega Swarm',
      warlord: 'subject-omega-x62113',
      pledge: 'hive-fleet-leviathan',
      synapse: 'praetorian-shadow',
    })
    expect(sorted(res.body.deck.cards)).toEqual([
      { slug: 'burrowing-trygon', quantity: 2 },
      { slug: 'consumption', quantity: 1 },
      { slug: 'strangleweb-termagant', quantity: 1 },
    ])
  })

  it('never takes Kariaq’s Grand Schemes as the pledge (decision 14)', async () => {
    const save = {
      ObjectStates: [
        {
          Name: 'Bag',
          ContainedObjects: [
            card('Kariaq Dreadking'),
            card('Grand Schemes'),
            card('Webway Schemes'),
            card('Despise'),
          ],
        },
      ],
    }
    const res = await importDeck('tts', JSON.stringify(save))
    expect(res.body.deck).toMatchObject({ warlord: 'kariaq-dreadking', pledge: null })
    expect(res.body.deck.cards).toEqual([{ slug: 'despise', quantity: 1 }])
  })

  it('rejects data that is not a TTS save', async () => {
    expect((await importDeck('tts', '{not json')).status).toBe(400)
    expect((await importDeck('tts', '{"foo": 1}')).status).toBe(400)
  })
})
