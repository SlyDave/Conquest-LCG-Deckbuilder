import { beforeAll, describe, expect, it } from 'vitest'
import { ApiClient, createSeededDb } from './harness'

let api: ApiClient

beforeAll(async () => {
  api = new ApiClient(await createSeededDb())
})

describe('catalogue', () => {
  it('lists packs in release order with card counts', async () => {
    const { status, body } = await api.get('/api/v1/packs')
    expect(status).toBe(200)
    const orders = body.items.map((p: { releaseOrder: number }) => p.releaseOrder)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
    expect(body.items[0]).toMatchObject({ slug: 'core-set', cycle: { slug: 'core-set' } })
    const total = body.items.reduce((n: number, p: { cardCount: number }) => n + p.cardCount, 0)
    expect(total).toBe(1054)
  })

  it('lists cycles with their packs', async () => {
    const { body } = await api.get('/api/v1/cycles')
    expect(body.items[0].slug).toBe('core-set')
    expect(body.items.every((c: { packs: unknown[] }) => c.packs.length > 0)).toBe(true)
  })

  it('lists the three formats with their rules, and the Apoka ban list', async () => {
    const list = await api.get('/api/v1/formats')
    expect(list.body.items.map((f: { slug: string }) => f.slug)).toEqual([
      'ffg',
      'apoka',
      'anything-goes',
    ])
    const [ffg, apoka, anything] = list.body.items
    expect(apoka).toMatchObject({
      name: 'Apoka',
      bannedCount: 15,
      isDefault: true,
      rules: { allowedPacks: null, banMode: 'warn', errata: 'latest', minimumDeckSize: 50 },
    })
    expect(ffg).toMatchObject({ bannedCount: 0, isDefault: false, rules: { banMode: 'ignore' } })
    expect(ffg.rules.allowedPacks).toContain('core-set')
    expect(ffg.rules.allowedPacks).not.toContain('last-stand')
    expect(anything).toMatchObject({ bannedCount: 0, rules: { allowedPacks: null } })

    const detail = await api.get('/api/v1/formats/apoka')
    expect(detail.body.banned).toHaveLength(15)
    expect(detail.body.rules.deckNameMax).toBe(27)
    expect(detail.body.banned.every((b: { card: { banned: boolean } }) => b.card.banned)).toBe(true)
    expect((await api.get('/api/v1/formats/standard')).status).toBe(404)
    const missing = await api.get('/api/v1/formats/highlander')
    expect(missing.status).toBe(404)
    const invalid = await api.get('/api/v1/formats/Not%20A%20Slug')
    expect(invalid.status).toBe(400)
  })

  it('lists planets and returns one with its rulings', async () => {
    const list = await api.get('/api/v1/planets')
    expect(list.body.items).toHaveLength(70)
    const filtered = await api.get('/api/v1/planets?cycle=bloodied-path-cycle')
    expect(filtered.body.items.length).toBeGreaterThan(0)
    expect(
      filtered.body.items.every(
        (p: { cycle: { slug: string } }) => p.cycle.slug === 'bloodied-path-cycle',
      ),
    ).toBe(true)

    const planet = await api.get('/api/v1/planets/agerath-minor')
    expect(planet.body).toMatchObject({
      slug: 'agerath-minor',
      sector: 'Nepthis',
      icons: { material: true, technology: true, strongpoint: false },
      pack: { slug: 'herald-of-the-plague-god' },
      faqs: expect.any(Array),
      clarifications: expect.any(Array),
    })
    expect((await api.get('/api/v1/planets/Agerath_Minor')).body.slug).toBe('agerath-minor')
    expect((await api.get('/api/v1/planets/nowhere')).status).toBe(404)
  })

  it('serves the OpenAPI document and the reference page', async () => {
    const doc = await api.get('/api/openapi.json')
    expect(doc.body.openapi).toMatch(/^3\.1/)
    const page = await api.get<string>('/api/docs')
    expect(page.headers.get('content-type')).toBe('text/html')
    expect(page.body).toContain('/api/openapi.json')
    // The viewer is bundled and served by the app, not fetched from a CDN.
    expect(page.body).toContain('<script src="/_scalar/api-reference.js">')
    expect(page.body).not.toMatch(/https?:\/\//)
    expect((await api.get('/api/health')).body).toEqual({ status: 'ok' })
  })
})
