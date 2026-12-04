import { eq, inArray } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import type { DeckSection } from '../../../shared/domain'
import type { Db } from '../../../server/db/client'
import { cards, deckCards, decks, users } from '../../../server/db/schema'
import { TTS_FALLBACK } from '../../../server/services/deck-export'
import { getTtsLookup } from '../../../server/services/tts-lookup'
import { ApiClient, createSeededDb } from './harness'

let db: Db
let api: ApiClient

const SEPARATOR = '-'.repeat(70)

function insertDeck(
  ownerId: string,
  deck: {
    key: string
    name: string
    warlord: string
    ally?: 'astra-militarum' | 'tau'
    cards: [slug: string, quantity: number, section: DeckSection][]
  },
) {
  const slugs = [deck.warlord, ...deck.cards.map(([slug]) => slug)]
  const ids = new Map(
    db
      .select({ id: cards.id, slug: cards.slug })
      .from(cards)
      .where(inArray(cards.slug, slugs))
      .all()
      .map((c) => [c.slug, c.id]),
  )
  const [row] = db
    .insert(decks)
    .values({
      publicKey: deck.key,
      ownerId,
      name: deck.name,
      warlordId: ids.get(deck.warlord)!,
      allyFaction: deck.ally ?? null,
    })
    .returning()
    .all()
  db.insert(deckCards)
    .values(
      deck.cards.map(([slug, quantity, section]) => ({
        deckId: row!.id,
        cardId: ids.get(slug)!,
        quantity,
        section,
      })),
    )
    .run()
}

beforeAll(async () => {
  db = await createSeededDb()
  api = new ApiClient(db)
  const [owner] = db.insert(users).values({ username: 'Calgar' }).returning().all()
  // No signature rows: the warlord's squad is filled in.
  insertDeck(owner!.id, {
    key: 'AbCdEf123',
    name: 'Ultramarines Strike',
    warlord: 'captain-cato-sicarius',
    ally: 'astra-militarum',
    cards: [
      ['gladius-strike-force', 1, 'pledge'],
      ['10th-company-scout', 3, 'army'],
      ['armored-fist-squad', 2, 'army'],
      ['fortress-monastery', 1, 'support'],
      ['mobilize-the-chapter', 1, 'support'],
      ['godwyn-pattern-bolter', 2, 'attachment'],
      ['drop-pod-assault', 3, 'event'],
    ],
  })
  insertDeck(owner!.id, {
    key: 'hive-fleet',
    name: 'Hungry',
    warlord: 'old-one-eye',
    cards: [
      ['lurking-hormagaunt', 4, 'signature'],
      ['praetorian-shadow', 1, 'synapse'],
      ['termagant', 2, 'army'],
    ],
  })
})

describe('GET /api/tts/', () => {
  it('greets the add-on', async () => {
    const res = await api.get('/api/tts/')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ message: 'You have reached the deckbuilder!' })
  })
})

describe('GET /api/iridial/{key}/', () => {
  it('returns the deck in the old plain-text format', async () => {
    const res = await api.get('/api/iridial/AbCdEf123/')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      message: 'DECK FOUND',
      deck_content: [
        'Ultramarines Strike',
        SEPARATOR,
        'Captain Cato Sicarius',
        'Space Marines (Astra Militarum)',
        'Gladius Strike Force',
        SEPARATOR,
        'Signature Squad',
        '',
        "1x Cato's Stronghold",
        "4x Sicarius's Chosen",
        '1x Tallassarian Tempest Blade',
        '2x The Fury of Sicarius',
        SEPARATOR,
        'Army',
        '',
        '3x 10th Company Scout',
        '2x Armored Fist Squad',
        SEPARATOR,
        'Support',
        '',
        '1x Fortress-Monastery',
        '1x Mobilize the Chapter',
        SEPARATOR,
        'Synapse',
        '',
        '',
        SEPARATOR,
        'Attachment',
        '',
        '2x Godwyn Pattern Bolter',
        '',
        SEPARATOR,
        'Event',
        '',
        '3x Drop Pod Assault',
        '',
        SEPARATOR,
        'Planet',
        '',
        '',
      ].join('\n'),
    })
  })

  it('writes the synapse line and omits a missing ally and pledge', async () => {
    const text: string = (await api.get('/api/iridial/hive-fleet')).body.deck_content
    expect(text).toContain(`"Old One Eye"\nTyranids\n${SEPARATOR}\nSignature Squad\n\n`)
    expect(text).toContain(`Synapse\n\n1x Praetorian Shadow\n${SEPARATOR}\nAttachment`)
  })

  it('reports a missing deck', async () => {
    expect((await api.get('/api/iridial/nope/')).body).toEqual({
      message: 'DECK NOT FOUND',
      deck_content: '',
    })
  })
})

/** The old site's TTS endpoint parsed the deck text; this replays its parsing. */
function parseLikeTheOldSite(text: string) {
  const headers = ['Planet', 'Signature Squad', 'Synapse', 'Attachment', 'Event', 'Army', 'Support']
  let lines = text.replaceAll(SEPARATOR, '').split('\n')
  for (const header of headers) {
    const at = lines.indexOf(header)
    if (at !== -1) lines.splice(at, 1)
  }
  lines = lines.filter((l) => l !== '')
  lines.splice(0, 1)
  lines.splice(1, 1)
  const pledges = new Set(['Gladius Strike Force'])
  return lines.map((line, i) =>
    i === 0 || pledges.has(line)
      ? { name: line, amount: 1 }
      : { name: line.slice(3), amount: Number(line[0]) },
  )
}

describe('GET /api/tts/{key}/', () => {
  it('returns parallel arrays in the old shape', async () => {
    const res = await api.get('/api/tts/AbCdEf123/')
    expect(res.status).toBe(200)
    const body = res.body
    expect(Object.keys(body)).toEqual([
      'message',
      'deck_content',
      'front',
      'back',
      'card_id',
      'deck_id',
      'height',
      'width',
      'amount',
      'desc',
      'hidden',
      'unique',
      'set_aside',
      'horizontal',
    ])
    expect(body.message).toBe('DECK FOUND')
    const rows = body.deck_content.length
    for (const key of Object.keys(body).filter((k) => k !== 'message')) {
      expect(body[key], key).toHaveLength(rows)
    }

    const text: string = (await api.get('/api/iridial/AbCdEf123')).body.deck_content
    const parsed = parseLikeTheOldSite(text)
    expect(body.deck_content).toEqual(parsed.map((p) => p.name.replaceAll(':', '')))
    expect(body.amount).toEqual(parsed.map((p) => p.amount))
  })

  it('carries the TTS data, set-aside and orientation of each card', async () => {
    const body = (await api.get('/api/tts/AbCdEf123')).body
    const lookup = await getTtsLookup()
    const row = (name: string) => body.deck_content.indexOf(name)

    const warlord = row('Captain Cato Sicarius')
    expect(warlord).toBe(0)
    const tts = lookup.get('captain-cato-sicarius')!
    expect(body.front[warlord]).toBe(tts.front)
    expect(body.back[warlord]).toBe(tts.back)
    expect(body.card_id[warlord]).toBe(tts.cardId)
    expect(body.deck_id[warlord]).toBe(tts.deckId)
    expect(body.desc[warlord]).toBe('{ "Resource":7, "Card":7 }')
    expect(body.hidden[warlord]).toBe(true)

    const pledge = row('Gladius Strike Force')
    expect(pledge).toBe(1)
    expect([body.set_aside[pledge], body.horizontal[pledge]]).toEqual([true, true])

    const scout = row('10th Company Scout')
    expect(body.amount[scout]).toBe(3)
    expect(body.desc[scout]).toBe('')
    expect([body.set_aside[scout], body.horizontal[scout]]).toEqual([false, false])

    // Preparation cards start set aside.
    expect(body.set_aside[row('Mobilize the Chapter')]).toBe(true)
    expect(body.set_aside[row('Fortress-Monastery')]).toBe(false)
  })

  it('sets synapses aside and falls back for cards without TTS data', async () => {
    const body = (await api.get('/api/tts/hive-fleet/')).body
    expect(body.deck_content).toEqual([
      'Old One Eye',
      'Lurking Hormagaunt',
      'Termagant',
      'Praetorian Shadow',
    ])
    expect(body.set_aside).toEqual([true, false, false, true])
    const termagant = body.deck_content.indexOf('Termagant')
    expect(body.card_id[termagant]).toBe(-1)
    expect(body.deck_id[termagant]).toBe(-1)
    expect(body.front[termagant]).toBe(TTS_FALLBACK.front)
    expect([body.width[termagant], body.height[termagant]]).toEqual([1, 1])
  })

  it('reports a missing deck', async () => {
    const res = await api.get('/api/tts/missing/')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ message: 'DECK NOT FOUND', deck_content: '' })
  })

  it('serves any deck by key, whatever its visibility', async () => {
    const deck = db.select().from(decks).where(eq(decks.publicKey, 'AbCdEf123')).get()
    expect(deck?.visibility).toBe('private')
  })
})
