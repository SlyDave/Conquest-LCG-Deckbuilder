import { beforeAll, describe, expect, it } from 'vitest'
import type { Db } from '../../../server/db/client'
import { ApiClient, createSeededDb, signedInClient } from './harness'

let db: Db
let anonymous: ApiClient

beforeAll(async () => {
  db = await createSeededDb()
  anonymous = new ApiClient(db)
})

describe('packs', () => {
  it('says what kind of product each pack is', async () => {
    const { body } = await anonymous.get('/api/v1/packs')
    const kinds = Object.fromEntries(
      body.items.map((p: { slug: string; kind: string }) => [p.slug, p.kind]),
    )
    expect(kinds['core-set']).toBe('core-set')
    expect(kinds['the-great-devourer']).toBe('deluxe-expansion')
    expect(kinds['legions-of-death']).toBe('deluxe-expansion')
    expect(kinds['the-howl-of-blackmane']).toBe('war-pack')
    const core = body.items.find((p: { slug: string }) => p.slug === 'core-set')
    expect(core.copyCount).toBeGreaterThan(core.cardCount)
    expect(core.planetCount).toBe(10)
  })

  it('lists the kind of every pack in a cycle', async () => {
    const { body } = await anonymous.get('/api/v1/cycles')
    const warlord = body.items.find((c: { slug: string }) => c.slug === 'warlord-cycle')
    expect(warlord.packs).toHaveLength(6)
    expect(warlord.packs.every((p: { kind: string }) => p.kind === 'war-pack')).toBe(true)
  })

  it('shows a pack’s cards with the copies in one box, and its planets', async () => {
    const { status, body } = await anonymous.get('/api/v1/packs/core-set')
    expect(status).toBe(200)
    expect(body).toMatchObject({ slug: 'core-set', kind: 'core-set', cycle: { official: true } })
    expect(body.cards).toHaveLength(body.cardCount)
    const total = body.cards.reduce(
      (n: number, c: { quantity: number | null }) => n + (c.quantity ?? 0),
      0,
    )
    expect(total).toBe(body.copyCount)
    expect(
      body.cards.every(
        (c: { card: { pack: { slug: string } } }) => c.card.pack.slug === 'core-set',
      ),
    ).toBe(true)
    expect(body.planets).toHaveLength(10)
    expect(body.siblings).toEqual([{ slug: 'core-set', name: 'Core Set', kind: 'core-set' }])

    const pack = await anonymous.get('/api/v1/packs/the-scourge')
    expect(pack.body.siblings.map((s: { slug: string }) => s.slug)).toContain(
      'the-howl-of-blackmane',
    )
    expect(pack.body.planets).toEqual([])
  })

  it('answers 404 for an unknown pack', async () => {
    expect((await anonymous.get('/api/v1/packs/no-such-pack')).status).toBe(404)
  })
})

describe('collection', () => {
  it('needs an account', async () => {
    expect((await anonymous.get('/api/v1/me/collection')).status).toBe(401)
    expect((await anonymous.put('/api/v1/me/collection', { packs: [] })).status).toBe(401)
  })

  it('starts empty, saves the packs a user owns and replaces them on the next save', async () => {
    const api = await signedInClient(db, 'collector')
    expect((await api.get('/api/v1/me/collection')).body).toEqual({ packs: [] })

    const saved = await api.put('/api/v1/me/collection', {
      packs: [
        { slug: 'the-scourge', quantity: 1 },
        { slug: 'core-set', quantity: 3 },
      ],
    })
    expect(saved.status).toBe(200)
    // Release order, whatever order they were sent in.
    expect(saved.body.packs).toEqual([
      { slug: 'core-set', quantity: 3 },
      { slug: 'the-scourge', quantity: 1 },
    ])
    expect((await api.get('/api/v1/me/collection')).body).toEqual(saved.body)

    const replaced = await api.put('/api/v1/me/collection', {
      packs: [{ slug: 'legions-of-death', quantity: 1 }],
    })
    expect(replaced.body.packs).toEqual([{ slug: 'legions-of-death', quantity: 1 }])

    // Another user's collection is separate.
    const other = await signedInClient(db, 'collector-two')
    expect((await other.get('/api/v1/me/collection')).body).toEqual({ packs: [] })
  })

  it('refuses unknown packs, repeated packs and impossible quantities', async () => {
    const api = await signedInClient(db, 'collector-three')
    const unknown = await api.put('/api/v1/me/collection', {
      packs: [{ slug: 'no-such-pack', quantity: 1 }],
    })
    expect(unknown.status).toBe(400)
    expect(unknown.body.errors[0]).toMatchObject({ path: 'packs.0.slug', code: 'unknown_pack' })
    const twice = await api.put('/api/v1/me/collection', {
      packs: [
        { slug: 'core-set', quantity: 1 },
        { slug: 'core-set', quantity: 2 },
      ],
    })
    expect(twice.status).toBe(400)
    for (const quantity of [0, 4, 1.5]) {
      const res = await api.put('/api/v1/me/collection', {
        packs: [{ slug: 'core-set', quantity }],
      })
      expect(res.status).toBe(400)
    }
    expect((await api.get('/api/v1/me/collection')).body).toEqual({ packs: [] })
  })

  it('filters cards to the packs a user owns, or to the ones they do not', async () => {
    const api = await signedInClient(db, 'collector-four')
    await api.put('/api/v1/me/collection', { packs: [{ slug: 'the-scourge', quantity: 1 }] })

    const owned = await api.get('/api/v1/cards?owned=true&pageSize=100')
    expect(owned.status).toBe(200)
    expect(owned.body.total).toBe(22)
    expect(
      owned.body.items.every((c: { pack: { slug: string } }) => c.pack.slug === 'the-scourge'),
    ).toBe(true)

    const missing = await api.get('/api/v1/cards?owned=false&pageSize=1')
    const all = await api.get('/api/v1/cards?pageSize=1')
    expect(missing.body.total).toBe(all.body.total - 22)

    const facets = await api.get('/api/v1/card-facets?owned=true')
    expect(facets.status).toBe(200)

    const legal = await api.get(
      '/api/v1/cards/legal?warlord=captain-cato-sicarius&format=apoka&owned=true&pageSize=100',
    )
    expect(legal.status).toBe(200)
    expect(
      legal.body.items.every(
        (i: { card: { pack: { slug: string } } }) => i.card.pack.slug === 'the-scourge',
      ),
    ).toBe(true)
  })

  it('needs an account to filter by ownership', async () => {
    const res = await anonymous.get('/api/v1/cards?owned=true')
    expect(res.status).toBe(401)
    expect((await anonymous.get('/api/v1/cards')).status).toBe(200)
  })

  it('forgets a user’s collection when the account goes', async () => {
    const api = await signedInClient(db, 'collector-five')
    await api.put('/api/v1/me/collection', { packs: [{ slug: 'core-set', quantity: 2 }] })
    const { users, userPacks } = await import('../../../server/db/schema')
    const { eq } = await import('drizzle-orm')
    db.delete(users).where(eq(users.id, api.userId)).run()
    expect(db.select().from(userPacks).where(eq(userPacks.userId, api.userId)).all()).toEqual([])
  })
})
