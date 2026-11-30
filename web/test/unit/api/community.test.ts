import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import type { RequestEvent } from 'nuxt/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '../../../server/db/client'
import { avatarPath, sniffImage } from '../../../server/services/avatars'
import { rateLimiter } from '../../../server/utils/rate-limit'
import avatarRoute from '../../../server/routes/uploads/avatars/[file].get'
import { ApiClient, createSeededDb, fillDeck, signedInClient } from './harness'

let db: Db
let anonymous: ApiClient
let alice: Awaited<ReturnType<typeof signedInClient>>
let bob: Awaited<ReturnType<typeof signedInClient>>
let mod: Awaited<ReturnType<typeof signedInClient>>
let publishedKey: string
let privateKey: string
let uploads: string

beforeAll(async () => {
  uploads = mkdtempSync(join(tmpdir(), 'conquest-uploads-'))
  process.env.UPLOADS_DIR = uploads
  db = await createSeededDb()
  anonymous = new ApiClient(db)
  alice = await signedInClient(db, 'Alice')
  bob = await signedInClient(db, 'Bob')
  mod = await signedInClient(db, 'Marshal', 'moderator')
  const cards = await fillDeck(anonymous, 'captain-cato-sicarius')
  const deck = { name: 'Alice’s Marines', warlord: 'captain-cato-sicarius', cards }
  publishedKey = (await alice.post('/api/v1/decks', deck)).body.deck.key
  await alice.post(`/api/v1/decks/${publishedKey}/publish`)
  privateKey = (await alice.post('/api/v1/decks', { ...deck, name: 'Draft' })).body.deck.key
})
afterAll(() => {
  rmSync(uploads, { recursive: true, force: true })
  delete process.env.UPLOADS_DIR
})
beforeEach(() => rateLimiter.reset())

describe('comments', () => {
  it('posts and lists comments on cards, with Markdown stored raw', async () => {
    const body = '**Great** card <script>alert(1)</script>'
    const res = await bob.post('/api/v1/cards/doom/comments', { body })
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      target: { kind: 'card', key: 'doom', name: 'Doom' },
      author: { username: 'Bob' },
      body,
      deleted: false,
      editedAt: null,
    })
    const list = await anonymous.get('/api/v1/cards/doom/comments')
    expect(list.body.total).toBe(1)
    expect(list.body.items[0].body).toBe(body)
    expect((await anonymous.post('/api/v1/cards/doom/comments', { body: 'hi' })).status).toBe(401)
    expect((await bob.post('/api/v1/cards/not-a-card/comments', { body: 'hi' })).status).toBe(404)
    expect((await bob.post('/api/v1/cards/doom/comments', { body: '   ' })).status).toBe(400)
    expect((await bob.post('/api/v1/cards/doom/comments', { body: 'x'.repeat(5001) })).status).toBe(
      400,
    )
  })

  it('allows deck comments on published decks, or by the owner', async () => {
    expect(
      (await bob.post(`/api/v1/decks/${publishedKey}/comments`, { body: 'Nice list' })).status,
    ).toBe(201)
    expect((await bob.post(`/api/v1/decks/${privateKey}/comments`, { body: 'Hm' })).status).toBe(
      404,
    )
    await alice.patch(`/api/v1/decks/${privateKey}`, { visibility: 'unlisted' })
    expect((await bob.post(`/api/v1/decks/${privateKey}/comments`, { body: 'Hm' })).status).toBe(
      403,
    )
    expect(
      (await alice.post(`/api/v1/decks/${privateKey}/comments`, { body: 'Note to self' })).status,
    ).toBe(201)
    const deck = await anonymous.get(`/api/v1/decks/${publishedKey}`)
    expect(deck.body.deck.commentCount).toBe(1)
  })

  it('lets only the author edit', async () => {
    const { id } = (await bob.post('/api/v1/cards/doom/comments', { body: 'First take' })).body
    expect((await alice.patch(`/api/v1/comments/${id}`, { body: 'Hijack' })).status).toBe(403)
    const edited = await bob.patch(`/api/v1/comments/${id}`, { body: 'Second take' })
    expect(edited.status).toBe(200)
    expect(edited.body.body).toBe('Second take')
    expect(edited.body.editedAt).toBeTruthy()
  })

  it('soft-deletes for the author, the deck owner and moderators only', async () => {
    const onDeck = (await bob.post(`/api/v1/decks/${publishedKey}/comments`, { body: 'Meh' })).body
    const onCard = (await bob.post('/api/v1/cards/doom/comments', { body: 'Rubbish' })).body
    const other = await signedInClient(db, 'Stranger')
    expect((await other.delete(`/api/v1/comments/${onDeck.id}`)).status).toBe(403)
    // The deck's owner may remove comments on their deck, but not elsewhere.
    expect((await alice.delete(`/api/v1/comments/${onCard.id}`)).status).toBe(403)
    expect((await alice.delete(`/api/v1/comments/${onDeck.id}`)).status).toBe(204)
    expect((await mod.delete(`/api/v1/comments/${onCard.id}`)).status).toBe(204)
    expect((await bob.delete(`/api/v1/comments/${onCard.id}`)).status).toBe(404)

    const list = await anonymous.get(`/api/v1/decks/${publishedKey}/comments`)
    const gone = list.body.items.find((c: { id: string }) => c.id === onDeck.id)
    expect(gone).toMatchObject({ deleted: true, body: null, author: null })
    expect((await bob.patch(`/api/v1/comments/${onDeck.id}`, { body: 'Back' })).status).toBe(404)
  })

  it('lists recent comments, newest first, without deleted ones or private decks', async () => {
    const res = await anonymous.get('/api/v1/comments/recent?pageSize=50')
    expect(res.status).toBe(200)
    const items = res.body.items as { deleted: boolean; target: { key: string } }[]
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((c) => !c.deleted)).toBe(true)
    expect(items.some((c) => c.target.key === privateKey)).toBe(false)
    const cardsOnly = await anonymous.get('/api/v1/comments/recent?kind=card')
    expect(
      cardsOnly.body.items.every((c: { target: { kind: string } }) => c.target.kind === 'card'),
    ).toBe(true)
  })

  it('limits posting to five a minute per user', async () => {
    const poster = await signedInClient(db, 'Chatterbox')
    for (let i = 0; i < 5; i++) {
      expect((await poster.post('/api/v1/cards/doom/comments', { body: `#${i}` })).status).toBe(201)
    }
    const blocked = await poster.post('/api/v1/cards/doom/comments', { body: 'one more' })
    expect(blocked.status).toBe(429)
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0)
    // Another user is unaffected.
    expect((await bob.post('/api/v1/cards/doom/comments', { body: 'still fine' })).status).toBe(201)
  })
})

describe('ratings', () => {
  it('rates, re-rates and unrates, matching the card detail', async () => {
    const first = await alice.put('/api/v1/cards/backlash/rating', { stars: 4 })
    expect(first.body).toEqual({ rating: { average: 4, count: 1 }, mine: 4 })
    await bob.put('/api/v1/cards/backlash/rating', { stars: 1 })
    const again = await alice.put('/api/v1/cards/backlash/rating', { stars: 5 })
    expect(again.body).toEqual({ rating: { average: 3, count: 2 }, mine: 5 })
    expect((await anonymous.get('/api/v1/cards/backlash')).body.rating).toEqual({
      average: 3,
      count: 2,
    })
    const removed = await alice.delete('/api/v1/cards/backlash/rating')
    expect(removed.body).toEqual({ rating: { average: 1, count: 1 }, mine: null })
    expect((await alice.put('/api/v1/cards/backlash/rating', { stars: 6 })).status).toBe(400)
    expect((await anonymous.put('/api/v1/cards/backlash/rating', { stars: 3 })).status).toBe(401)
  })

  it('reads back your own rating, so it survives a reload', async () => {
    await alice.put('/api/v1/cards/blood-angels-veterans/rating', { stars: 3 })
    const yours = await alice.get('/api/v1/cards/blood-angels-veterans/rating')
    expect(yours.status).toBe(200)
    expect(yours.body).toEqual({ rating: { average: 3, count: 1 }, mine: 3 })
    expect((await bob.get('/api/v1/cards/blood-angels-veterans/rating')).body.mine).toBeNull()
    expect((await anonymous.get('/api/v1/cards/blood-angels-veterans/rating')).body).toEqual({
      rating: { average: 3, count: 1 },
      mine: null,
    })
    expect((await anonymous.get('/api/v1/cards/no-such-card/rating')).status).toBe(404)
  })
})

describe('card views', () => {
  it('counts one view per client and card each hour, and ranks popular cards', async () => {
    expect(
      (await anonymous.post('/api/v1/cards/doom/view', undefined, { ip: '192.0.2.1' })).status,
    ).toBe(204)
    await anonymous.post('/api/v1/cards/doom/view', undefined, { ip: '192.0.2.1' })
    await anonymous.post('/api/v1/cards/doom/view', undefined, { ip: '192.0.2.2' })
    await anonymous.post('/api/v1/cards/backlash/view', undefined, { ip: '192.0.2.1' })
    expect((await anonymous.post('/api/v1/cards/nope/view')).status).toBe(404)
    const popular = await anonymous.get('/api/v1/cards/popular?days=1')
    expect(
      popular.body.items.map((i: { views: number; card: { slug: string } }) => [
        i.card.slug,
        i.views,
      ]),
    ).toEqual([
      ['doom', 2],
      ['backlash', 1],
    ])
  })
})

describe('profiles', () => {
  it('updates the display name and bio', async () => {
    const res = await alice.patch('/api/v1/me', { displayName: 'Alice of Macragge', bio: 'Hi' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ displayName: 'Alice of Macragge', bio: 'Hi' })
    expect((await alice.patch('/api/v1/me', { bio: 'x'.repeat(501) })).status).toBe(400)
    expect((await alice.patch('/api/v1/me', { bio: '' })).body.bio).toBeNull()
    expect((await anonymous.patch('/api/v1/me', { bio: 'x' })).status).toBe(401)
  })

  it('shows deck statistics: published ones to others, all to the owner', async () => {
    const theirs = (await bob.get('/api/v1/users/alice')).body
    expect(theirs.stats.factions).toEqual([{ faction: 'space-marines', count: 1 }])
    expect(theirs.stats.topWarlords[0]).toMatchObject({ slug: 'captain-cato-sicarius', count: 1 })
    expect(theirs.stats.latestDeck.key).toBe(publishedKey)
    const own = (await alice.get('/api/v1/users/alice')).body
    expect(own.stats.factions).toEqual([{ faction: 'space-marines', count: 2 }])
  })
})

describe('avatars', () => {
  const upload = (client: ApiClient, bytes: Uint8Array, name = 'me.png', type = 'image/png') => {
    const form = new FormData()
    form.append('file', new File([bytes], name, { type }))
    return client.request('POST', '/api/v1/me/avatar', { rawBody: form })
  }

  it('recognises images by their bytes', async () => {
    const png = await sharp({
      create: { width: 4, height: 4, channels: 3, background: '#808080' },
    })
      .png()
      .toBuffer()
    expect(sniffImage(png)).toBe('png')
    expect(sniffImage(new TextEncoder().encode('just some text'))).toBeNull()
  })

  it('re-encodes an upload to a 256×256 WebP and serves it', async () => {
    const jpeg = await sharp({
      create: { width: 600, height: 300, channels: 3, background: '#aa3300' },
    })
      .jpeg()
      .toBuffer()
    const res = await upload(alice, jpeg, '../../etc/passwd.jpg', 'image/jpeg')
    expect(res.status).toBe(200)
    expect(res.body.avatar).toMatch(/^\/uploads\/avatars\/[0-9a-f-]{36}\.webp$/)
    const fileName = res.body.avatar.split('/').at(-1)
    const stored = avatarPath(fileName)!
    expect(stored.startsWith(uploads)).toBe(true)
    const meta = await sharp(stored).metadata()
    expect(meta).toMatchObject({ format: 'webp', width: 256, height: 256 })
    expect((await anonymous.get('/api/v1/users/alice')).body.avatar).toBe(res.body.avatar)

    const served = (await avatarRoute({
      req: new Request(`http://localhost${res.body.avatar}`),
      url: new URL(`http://localhost${res.body.avatar}`),
      res: { status: 200, headers: new Headers() },
      context: { params: { file: fileName } },
    } as unknown as RequestEvent)) as Response
    expect(served.status).toBe(200)
    expect(served.headers.get('content-type')).toBe('image/webp')
    expect(served.headers.get('cache-control')).toMatch(/immutable/)

    // A new upload replaces the old file.
    const png = await sharp({
      create: { width: 300, height: 300, channels: 4, background: '#00000000' },
    })
      .png()
      .toBuffer()
    const second = await upload(alice, png)
    expect(second.status).toBe(200)
    expect(existsSync(stored)).toBe(false)
    expect((await alice.delete('/api/v1/me/avatar')).status).toBe(204)
    expect(existsSync(avatarPath(second.body.avatar.split('/').at(-1))!)).toBe(false)
  })

  it('rejects a text file renamed .png, oversized files, other types and non-multipart bodies', async () => {
    const text = await upload(bob, new TextEncoder().encode('not an image at all'), 'evil.png')
    expect(text.status).toBe(415)
    expect(text.body.type).toBe('urn:conquest:problem:invalid-upload')

    const gif = await upload(bob, new TextEncoder().encode('GIF89a......'), 'a.gif', 'image/gif')
    expect(gif.status).toBe(415)

    const big = new Uint8Array(2 * 1024 * 1024 + 1)
    big.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect((await upload(bob, big)).status).toBe(413)

    // PNG magic bytes but no image behind them.
    const fake = new Uint8Array(64)
    fake.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect((await upload(bob, fake)).status).toBe(415)

    const json = await bob.post('/api/v1/me/avatar', { file: 'x' })
    expect(json.status).toBe(415)
    expect((await upload(anonymous, fake)).status).toBe(401)
    expect(avatarPath('../../secret.webp')).toBeNull()
  })
})
