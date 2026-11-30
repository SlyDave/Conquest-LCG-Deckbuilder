import { eq } from 'drizzle-orm'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '../../../server/db/client'
import { decks as decksTable } from '../../../server/db/schema'
import { generatePublicKey } from '../../../server/services/deck-store'
import { rateLimiter } from '../../../server/utils/rate-limit'
import { ApiClient, createSeededDb, fillDeck, signedInClient } from './harness'

let db: Db
let owner: Awaited<ReturnType<typeof signedInClient>>
let other: Awaited<ReturnType<typeof signedInClient>>
let anonymous: ApiClient

interface Line {
  slug: string
  quantity: number
}

const legalFiller = (warlord: string, options?: Parameters<typeof fillDeck>[2]) =>
  fillDeck(anonymous, warlord, options)

let catoCards: Line[]

function catoDeck(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Ultramarines Strike',
    warlord: 'captain-cato-sicarius',
    allyFaction: 'astra-militarum',
    cards: catoCards,
    ...overrides,
  }
}

beforeAll(async () => {
  db = await createSeededDb()
  anonymous = new ApiClient(db)
  owner = await signedInClient(db, 'Calgar')
  other = await signedInClient(db, 'Tigurius')
  catoCards = await legalFiller('captain-cato-sicarius', { ally: 'astra-militarum' })
})
beforeEach(() => rateLimiter.reset())

describe('public keys', () => {
  it('are 12 URL-safe base62 characters and random', () => {
    const keys = new Set(Array.from({ length: 200 }, () => generatePublicKey()))
    expect(keys.size).toBe(200)
    for (const key of keys) expect(key).toMatch(/^[A-Za-z0-9]{12}$/)
  })
})

describe('deck CRUD and ownership', () => {
  it('creates a valid private deck with validation, derived squad and default format', async () => {
    const res = await owner.post('/api/v1/decks', catoDeck({ tags: ['competitive', 'casual'] }))
    expect(res.status).toBe(201)
    const deck = res.body.deck
    expect(deck.key).toMatch(/^[A-Za-z0-9]{12}$/)
    expect(deck).toMatchObject({
      name: 'Ultramarines Strike',
      visibility: 'private',
      isOwner: true,
      owner: { username: 'Calgar' },
      format: { slug: 'apoka', name: 'Apoka' },
      allyFaction: 'astra-militarum',
      pledge: null,
      synapse: null,
      tags: ['casual', 'competitive'],
      likes: { count: 0, likedByMe: false },
    })
    expect(deck.warlord.slug).toBe('captain-cato-sicarius')
    expect(deck.signatureSquad.reduce((n: number, e: Line) => n + e.quantity, 0)).toBe(8)
    expect(deck.validation).toMatchObject({ valid: true, errors: [] })
    expect(deck.validation.counts).toMatchObject({ main: 42, signature: 8, total: 50 })
  })

  it('saves invalid drafts and reports why', async () => {
    const res = await owner.post('/api/v1/decks', catoDeck({ cards: catoCards.slice(0, 3) }))
    expect(res.status).toBe(201)
    expect(res.body.deck.validation.valid).toBe(false)
    expect(res.body.deck.validation.errors.map((e: { code: string }) => e.code)).toContain(
      'deck.too_few_cards',
    )
  })

  it('ignores squad cards sent in the main deck and sums repeated lines', async () => {
    const res = await owner.post(
      '/api/v1/decks',
      catoDeck({
        cards: [
          { slug: 'sicariuss-chosen', quantity: 4 },
          { slug: catoCards[0]!.slug, quantity: 1 },
          { slug: catoCards[0]!.slug, quantity: 1 },
        ],
      }),
    )
    expect(res.body.deck.cards).toEqual([
      { quantity: 2, card: expect.objectContaining({ slug: catoCards[0]!.slug }) },
    ])
  })

  it('rejects bad input: long names, unknown cards, non-warlords, anonymous callers', async () => {
    const long = await owner.post('/api/v1/decks', catoDeck({ name: 'x'.repeat(28) }))
    expect(long.status).toBe(400)
    expect(long.body.errors[0]).toMatchObject({ location: 'body', path: 'name' })
    const unknown = await owner.post(
      '/api/v1/decks',
      catoDeck({ cards: [{ slug: 'no-such-card', quantity: 1 }] }),
    )
    expect(unknown.status).toBe(400)
    expect(unknown.body.errors[0]).toMatchObject({ path: 'cards.0.slug', code: 'unknown_card' })
    const notWarlord = await owner.post('/api/v1/decks', catoDeck({ warlord: 'doom' }))
    expect(notWarlord.status).toBe(400)
    expect((await anonymous.post('/api/v1/decks', catoDeck())).status).toBe(401)
  })

  it('accepts JSON bodies only, so cross-site forms cannot write', async () => {
    const res = await owner.request('POST', '/api/v1/decks', {
      rawBody: JSON.stringify(catoDeck()),
      headers: { 'content-type': 'text/plain' },
    })
    expect(res.status).toBe(415)
    expect(res.headers.get('content-type')).toBe('application/problem+json')
  })

  it('enforces the 27-character name with a CHECK constraint too', async () => {
    const created = (await owner.post('/api/v1/decks', catoDeck())).body.deck
    expect(() =>
      db
        .update(decksTable)
        .set({ name: 'y'.repeat(28) })
        .where(eq(decksTable.publicKey, created.key))
        .run(),
    ).toThrow(/CHECK constraint/)
  })

  it('lets only the owner read a private deck, and only the owner change it', async () => {
    const { key } = (await owner.post('/api/v1/decks', catoDeck())).body.deck
    expect((await owner.get(`/api/v1/decks/${key}`)).status).toBe(200)
    expect((await other.get(`/api/v1/decks/${key}`)).status).toBe(404)
    expect((await anonymous.get(`/api/v1/decks/${key}`)).status).toBe(404)

    await owner.patch(`/api/v1/decks/${key}`, { visibility: 'unlisted' })
    const seen = await other.get(`/api/v1/decks/${key}`)
    expect(seen.status).toBe(200)
    expect(seen.body.deck.isOwner).toBe(false)

    const patch = await other.patch(`/api/v1/decks/${key}`, { name: 'Mine now' })
    expect(patch.status).toBe(403)
    expect((await other.delete(`/api/v1/decks/${key}`)).status).toBe(403)
    expect((await other.post(`/api/v1/decks/${key}/publish`)).status).toBe(403)
    expect((await owner.get(`/api/v1/decks/${key}`)).body.deck.name).toBe('Ultramarines Strike')
  })

  it('updates fields, tags and cards, and deletes', async () => {
    const { key } = (await owner.post('/api/v1/decks', catoDeck())).body.deck
    const res = await owner.patch(`/api/v1/decks/${key}`, {
      name: 'Renamed',
      description: '## Plan\nWin.',
      tags: ['mono-core'],
      allyFaction: null,
      format: 'anything-goes',
    })
    expect(res.status).toBe(200)
    expect(res.body.deck).toMatchObject({
      name: 'Renamed',
      description: '## Plan\nWin.',
      tags: ['mono-core'],
      allyFaction: null,
      format: { slug: 'anything-goes' },
    })

    expect((await owner.delete(`/api/v1/decks/${key}`)).status).toBe(204)
    expect((await owner.get(`/api/v1/decks/${key}`)).status).toBe(404)
  })

  it('validates pledge and synapse slots', async () => {
    const res = await owner.post(
      '/api/v1/decks',
      catoDeck({ pledge: 'gladius-strike-force', synapse: 'stalking-lictor' }),
    )
    expect(res.body.deck.pledge.slug).toBe('gladius-strike-force')
    const codes = res.body.deck.validation.errors.map((e: { code: string }) => e.code)
    expect(codes).toContain('synapse.not_allowed')
    const fixed = await owner.patch(`/api/v1/decks/${res.body.deck.key}`, { synapse: null })
    expect(fixed.body.deck.validation.valid).toBe(true)
    expect(fixed.body.deck.validation.counts.pledge).toBe(1)
  })
})

describe('publishing, copying and likes', () => {
  it('refuses to publish an invalid deck, then publishes it once fixed', async () => {
    const { key } = (await owner.post('/api/v1/decks', catoDeck({ cards: catoCards.slice(1) })))
      .body.deck
    const refused = await owner.post(`/api/v1/decks/${key}/publish`)
    expect(refused.status).toBe(409)
    expect(refused.body.type).toBe('urn:conquest:problem:deck-invalid')
    expect(refused.body.errors.map((e: { code: string }) => e.code)).toContain('deck.too_few_cards')
    await owner.patch(`/api/v1/decks/${key}`, { cards: catoCards })
    const published = await owner.post(`/api/v1/decks/${key}/publish`)
    expect(published.status).toBe(200)
    expect(published.body.deck.visibility).toBe('published')
    expect(published.body.deck.publishedAt).toBeTruthy()

    // A published deck may not be broken by an edit…
    const broken = await owner.patch(`/api/v1/decks/${key}`, { cards: [] })
    expect(broken.status).toBe(409)
    expect((await owner.get(`/api/v1/decks/${key}`)).body.deck.cards.length).toBeGreaterThan(0)
    // …but it can be unpublished and then saved as a draft.
    const unpublished = await owner.post(`/api/v1/decks/${key}/unpublish`)
    expect(unpublished.body.deck).toMatchObject({ visibility: 'private', publishedAt: null })
    expect((await owner.patch(`/api/v1/decks/${key}`, { cards: [] })).status).toBe(200)
  })

  it('copies a visible deck into a private deck of the caller', async () => {
    const source = (await owner.post('/api/v1/decks', catoDeck({ tags: ['historical'] }))).body.deck
    await owner.post(`/api/v1/decks/${source.key}/publish`)
    const res = await other.post(`/api/v1/decks/${source.key}/copy`)
    expect(res.status).toBe(201)
    expect(res.body.deck).toMatchObject({
      name: 'Copy of Ultramarines Strike',
      visibility: 'private',
      owner: { username: 'Tigurius' },
      tags: ['historical'],
      copiedFrom: { key: source.key },
    })
    expect(res.body.deck.key).not.toBe(source.key)
    expect(res.body.deck.cards).toEqual(source.cards)

    const hidden = (await owner.post('/api/v1/decks', catoDeck())).body.deck
    expect((await other.post(`/api/v1/decks/${hidden.key}/copy`)).status).toBe(404)
  })

  it('likes and unlikes published decks only', async () => {
    const { key } = (await owner.post('/api/v1/decks', catoDeck())).body.deck
    expect((await other.put(`/api/v1/decks/${key}/like`)).status).toBe(404)
    await owner.post(`/api/v1/decks/${key}/publish`)
    expect((await other.put(`/api/v1/decks/${key}/like`)).body).toEqual({ liked: true, count: 1 })
    expect((await other.put(`/api/v1/decks/${key}/like`)).body).toEqual({ liked: true, count: 1 })
    expect((await owner.put(`/api/v1/decks/${key}/like`)).body.count).toBe(2)
    expect((await other.get(`/api/v1/decks/${key}`)).body.deck.likes).toEqual({
      count: 2,
      likedByMe: true,
    })
    const liked = await other.get('/api/v1/me/liked-decks')
    expect(liked.body.items.map((d: { key: string }) => d.key)).toContain(key)
    expect((await other.delete(`/api/v1/decks/${key}/like`)).body).toEqual({
      liked: false,
      count: 1,
    })
    expect((await anonymous.put(`/api/v1/decks/${key}/like`)).status).toBe(401)
  })
})

describe('validating unsaved decks', () => {
  it('validates a draft without signing in', async () => {
    const res = await anonymous.post('/api/v1/decks/validate', {
      name: '',
      warlord: 'captain-cato-sicarius',
      cards: [{ slug: 'doom', quantity: 4 }],
    })
    expect(res.status).toBe(200)
    expect(res.body.valid).toBe(false)
    const codes = res.body.errors.map((e: { code: string }) => e.code)
    expect(codes).toEqual(expect.arrayContaining(['deck.name.empty', 'deck.too_few_cards']))
    expect(res.body.counts.signature).toBe(8)
  })

  it('reports Apoka bans as warnings', async () => {
    const res = await anonymous.post('/api/v1/decks/validate', {
      name: 'Bans',
      warlord: 'captain-cato-sicarius',
      cards: [{ slug: 'exterminatus', quantity: 1 }],
    })
    expect(res.body.warnings.map((w: { code: string }) => w.code)).toContain('card.banned')
  })
})

describe('searching decks', () => {
  let tauKey: string
  beforeAll(async () => {
    const starblaze = await legalFiller('commander-starblaze', { ally: 'astra-militarum' })
    const tau = (
      await other.post('/api/v1/decks', {
        name: 'Starblaze Auxiliaries',
        warlord: 'commander-starblaze',
        allyFaction: 'astra-militarum',
        cards: starblaze,
        tags: ['competitive'],
        format: 'apoka',
      })
    ).body.deck
    tauKey = tau.key
    await other.post(`/api/v1/decks/${tauKey}/publish`)
    await owner.put(`/api/v1/decks/${tauKey}/like`)
    const cato = (await owner.post('/api/v1/decks', catoDeck({ name: 'Searchable Cato' }))).body
      .deck
    await owner.post(`/api/v1/decks/${cato.key}/publish`)
    await owner.post('/api/v1/decks', catoDeck({ name: 'Secret Cato' }))
  })

  const keys = (res: { body: { items: { key: string; name: string }[] } }) =>
    res.body.items.map((d) => d.name)

  it('lists published decks only', async () => {
    const res = await anonymous.get('/api/v1/decks?pageSize=100')
    expect(keys(res)).toContain('Starblaze Auxiliaries')
    expect(keys(res)).toContain('Searchable Cato')
    expect(keys(res)).not.toContain('Secret Cato')
    expect(res.body.items.every((d: { visibility: string }) => d.visibility === 'published')).toBe(
      true,
    )
  })

  it('filters by name, creator, warlord, faction, tag, format and card', async () => {
    const one = async (query: string) => keys(await anonymous.get(`/api/v1/decks?${query}`))
    expect(await one('q=auxil')).toEqual(['Starblaze Auxiliaries'])
    expect(await one('creator=tigur')).toEqual(['Starblaze Auxiliaries'])
    expect(await one('warlord=commander-starblaze')).toEqual(['Starblaze Auxiliaries'])
    expect(await one('faction=tau')).toEqual(['Starblaze Auxiliaries'])
    expect(await one('tag=competitive')).toEqual(['Starblaze Auxiliaries'])
    expect(await one('format=ffg')).toEqual([])
    expect(await one('containsCard=ardent-auxiliaries')).toEqual(['Starblaze Auxiliaries'])
    expect(await one('q=searchable&containsCard=sicariuss-chosen')).toEqual(['Searchable Cato'])
    expect(await one('q=50%25')).toEqual([])
  })

  it('filters by allowed packs', async () => {
    const all = (await anonymous.get('/api/v1/packs')).body.items.map(
      (p: { slug: string }) => p.slug,
    )
    expect(keys(await anonymous.get(`/api/v1/decks?pack=${all.join(',')}`))).toContain(
      'Starblaze Auxiliaries',
    )
    expect(keys(await anonymous.get('/api/v1/decks?pack=core-set'))).toEqual([])
  })

  it('sorts by likes and name, and pages', async () => {
    const byLikes = await anonymous.get('/api/v1/decks?sort=likes')
    expect(byLikes.body.items[0].key).toBe(tauKey)
    expect(byLikes.body.items[0].likeCount).toBe(1)
    const byName = await anonymous.get('/api/v1/decks?sort=name&pageSize=1&page=1')
    expect(byName.body).toMatchObject({ page: 1, pageSize: 1 })
    expect(byName.body.total).toBeGreaterThan(1)
    expect(byName.body.items).toHaveLength(1)
  })

  it('lists a user’s decks: published to others, everything to themselves', async () => {
    const theirs = await other.get('/api/v1/users/calgar/decks?pageSize=100')
    expect(keys(theirs)).not.toContain('Secret Cato')
    const mine = await owner.get('/api/v1/users/calgar/decks?pageSize=100')
    expect(keys(mine)).toContain('Secret Cato')
    expect(keys(await owner.get('/api/v1/me/decks?pageSize=100'))).toContain('Secret Cato')
    expect((await anonymous.get('/api/v1/me/decks')).status).toBe(401)
    expect((await anonymous.get('/api/v1/users/nobody/decks')).status).toBe(404)
  })

  it('searches your own decks, drafts included, with owner=me', async () => {
    const mine = await owner.get('/api/v1/decks?owner=me&pageSize=100')
    expect(mine.status).toBe(200)
    expect(keys(mine)).toEqual(expect.arrayContaining(['Secret Cato', 'Searchable Cato']))
    expect(keys(mine)).not.toContain('Starblaze Auxiliaries')
    expect(keys(await owner.get('/api/v1/decks?owner=me&q=secret'))).toEqual(['Secret Cato'])
    const drafts = await owner.get('/api/v1/decks?owner=me&visibility=private,unlisted')
    expect(keys(drafts)).toContain('Secret Cato')
    expect(keys(drafts)).not.toContain('Searchable Cato')
    const published = await owner.get('/api/v1/decks?owner=me&visibility=published')
    expect(keys(published)).toContain('Searchable Cato')
    expect(keys(published)).not.toContain('Secret Cato')
    const paged = await owner.get('/api/v1/decks?owner=me&pageSize=1&sort=name')
    expect(paged.body.items).toHaveLength(1)
    expect(paged.body.total).toBe(mine.body.total)

    // Never anyone else's drafts, and never without a session.
    expect(keys(await other.get('/api/v1/decks?owner=me&pageSize=100'))).not.toContain(
      'Secret Cato',
    )
    expect(keys(await anonymous.get('/api/v1/decks?visibility=private'))).toEqual([])
    const anon = await anonymous.get('/api/v1/decks?owner=me')
    expect(anon.status).toBe(401)
    expect((await anonymous.get('/api/v1/decks?owner=someone')).status).toBe(400)
  })
})

describe('the builder’s legal card filter', () => {
  const legal = (query: string) => anonymous.get(`/api/v1/cards/legal?${query}`)
  const slugs = (res: { body: { items: { card: { slug: string } }[] } }) =>
    res.body.items.map((i) => i.card.slug)

  it('keeps Starblaze to Tau and common Astra Militarum cards', async () => {
    const res = await legal('warlord=commander-starblaze&ally=astra-militarum&pageSize=100&page=1')
    const factions = new Set(
      res.body.items.map((i: { card: { faction: string } }) => i.card.faction),
    )
    expect([...factions].every((f) => ['tau', 'astra-militarum', 'neutral'].includes(f))).toBe(true)
    const chaos = await legal('warlord=commander-starblaze&faction=chaos')
    expect(chaos.body.total).toBe(0)
    const loyalAm = await legal(
      'warlord=commander-starblaze&ally=astra-militarum&faction=astra-militarum&loyalty=loyal',
    )
    expect(loyalAm.body.total).toBe(0)
  })

  it('explains illegal cards when asked', async () => {
    const res = await legal(
      'warlord=commander-starblaze&faction=chaos&includeIllegal=true&pageSize=5',
    )
    expect(res.body.total).toBeGreaterThan(0)
    expect(res.body.items[0]).toMatchObject({ legal: false, maxCopies: 0 })
    expect(res.body.items[0].illegalReason).toMatch(/cannot be included/)
  })

  it('gives Gorzod only common Space Marines and Astra Militarum Vehicle army units', async () => {
    const res = await legal('warlord=gorzod&faction=space-marines,astra-militarum&pageSize=100')
    expect(res.body.total).toBeGreaterThan(0)
    for (const item of res.body.items) {
      expect(item.card.type).toBe('army')
      expect(item.card.loyalty).toBe('common')
      expect(item.card.traits).toContain('Vehicle')
    }
  })

  it('offers a Tyranid deck synapse units but no neutral army units', async () => {
    const synapses = await legal('warlord=old-one-eye&type=synapse')
    expect(slugs(synapses)).toContain('stalking-lictor')
    expect(synapses.body.items[0].maxCopies).toBe(1)
    const neutralArmy = await legal('warlord=old-one-eye&faction=neutral&type=army')
    expect(neutralArmy.body.total).toBe(0)
    const elsewhere = await legal('warlord=captain-cato-sicarius&type=synapse')
    expect(elsewhere.body.total).toBe(0)
  })

  it('lets a Necron deck take common army units of the wheel factions', async () => {
    const res = await legal('warlord=anrakyr-the-traveller&faction=orks&type=army&pageSize=100')
    expect(res.body.total).toBeGreaterThan(0)
    expect(
      res.body.items.every((i: { card: { loyalty: string } }) => i.card.loyalty === 'common'),
    ).toBe(true)
    const events = await legal('warlord=anrakyr-the-traveller&faction=orks&type=event')
    expect(events.body.total).toBe(0)
  })

  it('never lists the warlord’s own squad, tokens or warlords, and flags bans', async () => {
    const res = await legal('warlord=captain-cato-sicarius&q=sicarius')
    expect(slugs(res)).not.toContain('sicariuss-chosen')
    expect(slugs(res)).not.toContain('captain-cato-sicarius')
    const banned = await legal('warlord=captain-cato-sicarius&q=exterminatus')
    expect(banned.body.items[0]).toMatchObject({ legal: true, maxCopies: 3 })
    expect(banned.body.items[0].warnings[0]).toMatch(/banned/)
    const ffg = await legal('warlord=captain-cato-sicarius&q=exterminatus&format=ffg')
    expect(ffg.body.items[0].warnings).toEqual([])
  })

  it('answers 404 for an unknown warlord', async () => {
    expect((await legal('warlord=nobody-at-all')).status).toBe(404)
  })
})

describe('export, stats and the legacy TTS endpoint', () => {
  let key: string
  beforeAll(async () => {
    const res = await owner.post(
      '/api/v1/decks',
      catoDeck({ name: 'Export Me', pledge: 'gladius-strike-force' }),
    )
    key = res.body.deck.key
    await owner.post(`/api/v1/decks/${key}/publish`)
  })

  it('exports the old text format, matching the Iridial endpoint', async () => {
    const res = await anonymous.get(`/api/v1/decks/${key}/export?format=text`)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ format: 'text', fileName: 'Export-Me.txt' })
    const iridial = await anonymous.get(`/api/iridial/${key}/`)
    expect(res.body.content).toBe(iridial.body.deck_content)
    expect(res.body.content).toContain('Space Marines (Astra Militarum)\nGladius Strike Force\n')
  })

  it('serves a deck made through the new API to the TTS add-on', async () => {
    const res = await anonymous.get(`/api/tts/${key}/`)
    expect(res.body.message).toBe('DECK FOUND')
    expect(res.body.deck_content.slice(0, 2)).toEqual([
      'Captain Cato Sicarius',
      'Gladius Strike Force',
    ])
    expect(res.body.deck_content).toContain("Sicarius's Chosen")
    const total = (res.body.amount as number[]).reduce((a, b) => a + b, 0)
    expect(total).toBe(1 + 1 + 50)
  })

  it('exports OCTGN and TTS JSON', async () => {
    const octgn = (await anonymous.get(`/api/v1/decks/${key}/export?format=octgn`)).body
    expect(octgn.content).toMatch(/^Warlord\n1x Captain Cato Sicarius\n/)
    expect(octgn.content).toContain('1x Gladius Strike Force')
    const tts = (await anonymous.get(`/api/v1/decks/${key}/export?format=tts-json`)).body
    const save = JSON.parse(tts.content)
    expect(save.ObjectStates.at(-1).ContainedObjects).toHaveLength(50)
    expect(save.ObjectStates[0].Nickname).toBe('Captain Cato Sicarius')
  })

  it('computes deck statistics', async () => {
    const res = await anonymous.get(`/api/v1/decks/${key}/stats`)
    expect(res.status).toBe(200)
    expect(res.body.cardCount).toBe(50)
    const curveTotal = res.body.costCurve.reduce(
      (n: number, c: { count: number }) => n + c.count,
      0,
    )
    expect(curveTotal).toBeLessThanOrEqual(50)
    expect(res.body.byFaction['space-marines']).toBeGreaterThan(0)
    expect(res.body.commandIcons).toBeGreaterThan(0)
    expect(res.body.averageCost).toBeGreaterThan(0)
  })
})
