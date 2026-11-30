import { eq } from 'drizzle-orm'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '../../../server/db/client'
import { authIdentities, cards, decks, users } from '../../../server/db/schema'
import { RateLimiter, RATE_LIMITS, rateLimiter } from '../../../server/utils/rate-limit'
import { ApiClient, createSeededDb, SESSION_COOKIE_NAME } from './harness'

let db: Db

beforeAll(async () => {
  db = await createSeededDb()
})
beforeEach(() => rateLimiter.reset())

const password = 'correct horse battery'

describe('registration, sign-in and sign-out', () => {
  it('registers, keeps the session, signs out and back in', async () => {
    const api = new ApiClient(db)
    const registered = await api.post('/api/v1/auth/register', { username: 'Dave', password })
    expect(registered.status).toBe(201)
    expect(registered.body.user).toMatchObject({ username: 'Dave', role: 'user' })
    expect(api.cookies.has(SESSION_COOKIE_NAME)).toBe(true)
    const setCookie = registered.headers.getSetCookie().join('\n')
    expect(setCookie).toMatch(/HttpOnly/i)
    expect(setCookie).toMatch(/SameSite=Lax/i)

    const identity = db
      .select()
      .from(authIdentities)
      .where(eq(authIdentities.userId, registered.body.user.id))
      .get()
    expect(identity).toMatchObject({ provider: 'password', providerUserId: 'dave' })
    expect(identity?.passwordHash).toMatch(/^\$argon2id\$/)

    expect((await api.get('/api/v1/auth/me')).body.user).toEqual(registered.body.user)

    const out = await api.post('/api/v1/auth/logout')
    expect(out.status).toBe(204)
    expect(out.body).toBeNull()
    expect(api.cookies.has(SESSION_COOKIE_NAME)).toBe(false)
    expect((await api.get('/api/v1/auth/me')).body).toEqual({ user: null })

    const back = await api.post('/api/v1/auth/login', { username: 'DAVE', password })
    expect(back.status).toBe(200)
    expect(back.body.user.username).toBe('Dave')
    expect((await api.get('/api/v1/auth/me')).body.user.id).toBe(registered.body.user.id)
  })

  it('treats usernames as taken regardless of case', async () => {
    const api = new ApiClient(db)
    expect(
      (await api.post('/api/v1/auth/register', { username: 'Sly_Marbo', password })).status,
    ).toBe(201)
    const again = await new ApiClient(db).post('/api/v1/auth/register', {
      username: 'sly_marbo',
      password,
    })
    expect(again.status).toBe(409)
    expect(again.body).toMatchObject({
      type: 'urn:conquest:problem:username-taken',
      errors: [{ location: 'body', path: 'username' }],
    })
  })

  it('validates usernames and passwords', async () => {
    const res = await new ApiClient(db).post('/api/v1/auth/register', {
      username: 'no spaces!',
      password: 'short',
    })
    expect(res.status).toBe(400)
    expect(res.body.errors.map((e: { path: string }) => e.path).sort()).toEqual([
      'password',
      'username',
    ])
    const long = await new ApiClient(db).post('/api/v1/auth/register', {
      username: 'ab',
      password: 'x'.repeat(257),
    })
    expect(long.body.errors).toHaveLength(2)
    const missing = await new ApiClient(db).post('/api/v1/auth/register')
    expect(missing.status).toBe(400)
    const malformed = await new ApiClient(db).request('POST', '/api/v1/auth/login', {
      rawBody: '{nope',
      headers: { 'content-type': 'application/json' },
    })
    expect(malformed.status).toBe(400)
    expect(malformed.body.detail).toMatch(/JSON/)
  })

  it('gives the same answer for an unknown user and a wrong password', async () => {
    const api = new ApiClient(db)
    await api.post('/api/v1/auth/register', { username: 'Gaunt', password })
    const wrong = await new ApiClient(db).post('/api/v1/auth/login', {
      username: 'Gaunt',
      password: 'not the password',
    })
    const unknown = await new ApiClient(db).post('/api/v1/auth/login', {
      username: 'Nobody',
      password: 'not the password',
    })
    expect(wrong.status).toBe(401)
    expect(unknown.status).toBe(401)
    expect(unknown.body).toEqual(wrong.body)
  })

  it('limits sign-in attempts per client', async () => {
    const api = new ApiClient(db)
    const attempt = (ip: string) =>
      api.request('POST', '/api/v1/auth/login', {
        body: { username: 'Nobody', password: 'whatever-it-is' },
        ip,
      })
    for (let i = 0; i < RATE_LIMITS.login.limit; i++) {
      expect((await attempt('198.51.100.7')).status).toBe(401)
    }
    const blocked = await attempt('198.51.100.7')
    expect(blocked.status).toBe(429)
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(blocked.body.type).toBe('urn:conquest:problem:rate-limited')
    expect((await attempt('198.51.100.8')).status).toBe(401)
  })

  it('limits registrations per client', async () => {
    const api = new ApiClient(db)
    for (let i = 0; i < RATE_LIMITS.register.limit; i++) {
      const res = await api.request('POST', '/api/v1/auth/register', {
        body: { username: `guardsman-${i}`, password },
        ip: '198.51.100.9',
      })
      expect(res.status).toBe(201)
    }
    const blocked = await api.request('POST', '/api/v1/auth/register', {
      body: { username: 'Trooper', password },
      ip: '198.51.100.9',
    })
    expect(blocked.status).toBe(429)
  })
})

describe('the current user', () => {
  it('reports the display name and avatar, current with the profile', async () => {
    const api = new ApiClient(db)
    const registered = await api.post('/api/v1/auth/register', { username: 'Yarrick', password })
    expect(registered.body.user).toEqual({
      id: expect.any(String),
      username: 'Yarrick',
      role: 'user',
      displayName: null,
      avatar: null,
    })
    await api.patch('/api/v1/me', { displayName: 'Commissar Yarrick' })
    db.update(users)
      .set({ avatar: '/uploads/avatars/x.webp' })
      .where(eq(users.id, registered.body.user.id))
      .run()
    expect((await api.get('/api/v1/auth/me')).body.user).toMatchObject({
      username: 'Yarrick',
      displayName: 'Commissar Yarrick',
      avatar: '/uploads/avatars/x.webp',
    })
    const login = await new ApiClient(db).post('/api/v1/auth/login', {
      username: 'yarrick',
      password,
    })
    expect(login.body.user.displayName).toBe('Commissar Yarrick')
  })

  it('reads as signed out once the account is gone', async () => {
    const api = new ApiClient(db)
    const registered = await api.post('/api/v1/auth/register', { username: 'Ephemeral', password })
    db.delete(users).where(eq(users.id, registered.body.user.id)).run()
    expect((await api.get('/api/v1/auth/me')).body).toEqual({ user: null })
  })
})

describe('changing the password', () => {
  const newPassword = 'a brand new passphrase'

  it('needs the current password, then rotates the session and swaps the password', async () => {
    const api = new ApiClient(db)
    const registered = await api.post('/api/v1/auth/register', { username: 'Creed', password })
    const before = api.cookies.get(SESSION_COOKIE_NAME)

    const wrong = await api.post('/api/v1/auth/password', {
      currentPassword: 'not my password',
      newPassword,
    })
    expect(wrong.status).toBe(400)
    expect(wrong.body.errors).toEqual([expect.objectContaining({ path: 'currentPassword' })])

    const same = await api.post('/api/v1/auth/password', {
      currentPassword: password,
      newPassword: password,
    })
    expect(same.status).toBe(400)
    expect(same.body.errors).toEqual([expect.objectContaining({ path: 'newPassword' })])

    const short = await api.post('/api/v1/auth/password', {
      currentPassword: password,
      newPassword: 'short',
    })
    expect(short.status).toBe(400)

    const changed = await api.post('/api/v1/auth/password', {
      currentPassword: password,
      newPassword,
    })
    expect(changed.status).toBe(204)
    expect(changed.body).toBeNull()
    expect(changed.headers.getSetCookie().join('\n')).toContain(SESSION_COOKIE_NAME)
    expect(api.cookies.get(SESSION_COOKIE_NAME)).not.toBe(before)
    expect((await api.get('/api/v1/auth/me')).body.user.id).toBe(registered.body.user.id)

    const identity = db
      .select()
      .from(authIdentities)
      .where(eq(authIdentities.userId, registered.body.user.id))
      .get()
    expect(identity?.passwordHash).toMatch(/^\$argon2id\$/)
    const oldLogin = await new ApiClient(db).post('/api/v1/auth/login', {
      username: 'Creed',
      password,
    })
    expect(oldLogin.status).toBe(401)
    const newLogin = await new ApiClient(db).post('/api/v1/auth/login', {
      username: 'Creed',
      password: newPassword,
    })
    expect(newLogin.status).toBe(200)
  })

  it('signs out every other device', async () => {
    const laptop = new ApiClient(db)
    await laptop.post('/api/v1/auth/register', { username: 'Harker', password })
    const phone = new ApiClient(db)
    expect((await phone.post('/api/v1/auth/login', { username: 'Harker', password })).status).toBe(
      200,
    )
    expect((await phone.get('/api/v1/auth/me')).body.user?.username).toBe('Harker')

    const changed = await laptop.post('/api/v1/auth/password', {
      currentPassword: password,
      newPassword,
    })
    expect(changed.status).toBe(204)
    expect((await laptop.get('/api/v1/auth/me')).body.user?.username).toBe('Harker')
    expect((await phone.get('/api/v1/auth/me')).body.user ?? null).toBeNull()
  })

  it('needs a session', async () => {
    const res = await new ApiClient(db).post('/api/v1/auth/password', {
      currentPassword: password,
      newPassword,
    })
    expect(res.status).toBe(401)
  })

  it('refuses accounts without a password', async () => {
    const api = new ApiClient(db)
    const registered = await api.post('/api/v1/auth/register', { username: 'Sso_Only', password })
    db.update(authIdentities)
      .set({ passwordHash: null })
      .where(eq(authIdentities.userId, registered.body.user.id))
      .run()
    const res = await api.post('/api/v1/auth/password', { currentPassword: password, newPassword })
    expect(res.status).toBe(409)
  })

  it('is rate-limited like sign-in', async () => {
    const api = new ApiClient(db)
    await api.post(
      '/api/v1/auth/register',
      { username: 'Guesser', password },
      { ip: '198.51.100.20' },
    )
    const attempt = () =>
      api.request('POST', '/api/v1/auth/password', {
        body: { currentPassword: 'a wrong guess', newPassword },
        ip: '198.51.100.21',
      })
    for (let i = 0; i < RATE_LIMITS.login.limit; i++) expect((await attempt()).status).toBe(400)
    const blocked = await attempt()
    expect(blocked.status).toBe(429)
    expect(blocked.body.type).toBe('urn:conquest:problem:rate-limited')
  })
})

describe('RateLimiter', () => {
  it('uses a sliding window', () => {
    let now = 0
    const limiter = new RateLimiter(() => now)
    const rule = { name: 't', limit: 2, windowMs: 1000 }
    expect(limiter.hit(rule, 'a').allowed).toBe(true)
    now = 500
    expect(limiter.hit(rule, 'a').allowed).toBe(true)
    expect(limiter.hit(rule, 'a')).toEqual({ allowed: false, remaining: 0, retryAfter: 1 })
    expect(limiter.hit(rule, 'b').allowed).toBe(true)
    now = 1001
    expect(limiter.hit(rule, 'a').allowed).toBe(true)
    expect(limiter.hit(rule, 'a').allowed).toBe(false)
    now = 1501
    expect(limiter.hit(rule, 'a').allowed).toBe(true)
  })
})

describe('GET /api/v1/users/{username}', () => {
  it('returns a public profile with the published deck count', async () => {
    const [user] = db
      .insert(users)
      .values({ username: 'Ciaphas', displayName: 'Ciaphas Cain', bio: 'Hero of the Imperium' })
      .returning()
      .all()
    const warlord = db.select().from(cards).where(eq(cards.slug, 'captain-cato-sicarius')).get()!
    db.insert(decks)
      .values([
        {
          publicKey: 'pub-1',
          ownerId: user!.id,
          name: 'One',
          warlordId: warlord.id,
          visibility: 'published',
        },
        {
          publicKey: 'pub-2',
          ownerId: user!.id,
          name: 'Two',
          warlordId: warlord.id,
          visibility: 'private',
        },
      ])
      .run()
    const res = await new ApiClient(db).get('/api/v1/users/ciaphas')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      username: 'Ciaphas',
      displayName: 'Ciaphas Cain',
      avatar: null,
      bio: 'Hero of the Imperium',
      createdAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
      publishedDeckCount: 1,
      stats: {
        factions: [{ faction: 'space-marines', count: 1 }],
        topWarlords: [{ slug: 'captain-cato-sicarius', name: 'Captain Cato Sicarius', count: 1 }],
        latestDeck: expect.objectContaining({ key: 'pub-1', name: 'One' }),
      },
    })
    expect((await new ApiClient(db).get('/api/v1/users/nobody')).status).toBe(404)
  })
})
