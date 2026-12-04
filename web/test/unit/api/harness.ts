import { readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import type { RequestEvent } from 'nuxt/server'
import { createDb, migrateDb, type Db } from '../../../server/db/client'
import { readSeedData } from '../../../server/db/seed/files'
import { loadSeedData } from '../../../server/db/seed/load'
import type { ApiEventHandler } from '../../../server/utils/api-handler'
import type { AppRequestContext } from '../../../server/utils/context'

export const webDir = resolve(import.meta.dirname, '../../..')
export const apiDir = join(webDir, 'server/api')

let seedData: ReturnType<typeof readSeedData> | undefined

/** A fresh in-memory database with every migration and the real seed data. */
export async function createSeededDb(): Promise<Db> {
  const db = createDb(':memory:')
  migrateDb(db, join(webDir, 'server/db/migrations'))
  seedData ??= readSeedData(join(webDir, 'data'))
  loadSeedData(db, await seedData)
  return db
}

export interface RouteFile {
  file: string
  method: string
  /** OpenAPI-style path, without a trailing slash. */
  path: string
}

/** Maps a Nitro file route (`v1/cards/[slug].get.ts`) to its method and path. */
export function routeOfFile(relativePath: string): RouteFile {
  const match = /^(.*)\.(get|post|put|patch|delete)\.ts$/.exec(relativePath)
  if (!match?.[1] || !match[2])
    throw new Error(`Route file without a method suffix: ${relativePath}`)
  const segments = match[1]
    .split('/')
    .filter((s) => s !== 'index')
    .map((s) => s.replace(/^\[(\w+)\]$/, '{$1}'))
  return {
    file: relativePath,
    method: match[2].toUpperCase(),
    path: ['/api', ...segments].join('/'),
  }
}

export function listRouteFiles(dir = apiDir): RouteFile[] {
  return (readdirSync(dir, { recursive: true }) as string[])
    .filter((f) => f.endsWith('.ts'))
    .map((f) => routeOfFile(relative(dir, join(dir, f)).split('\\').join('/')))
    .sort((a, b) => a.file.localeCompare(b.file))
}

/** Static segments before parameters, as Nitro's router matches (`cards/legal` before `cards/{slug}`). */
function byRouterPriority(a: RouteFile, b: RouteFile): number {
  const segments = (r: RouteFile) => r.path.split('/')
  const [sa, sb] = [segments(a), segments(b)]
  for (let i = 0; i < Math.min(sa.length, sb.length); i++) {
    const pa = sa[i]!.startsWith('{') ? 1 : 0
    const pb = sb[i]!.startsWith('{') ? 1 : 0
    if (pa !== pb) return pa - pb
    if (sa[i] !== sb[i]) return sa[i]!.localeCompare(sb[i]!)
  }
  return sa.length - sb.length || a.file.localeCompare(b.file)
}

export const normalisePath = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path)

function matchRoute(route: RouteFile, method: string, pathname: string) {
  if (route.method !== method) return null
  const names: string[] = []
  const pattern = route.path.replace(/[.]/g, '\\.').replace(/\{(\w+)\}/g, (_, name: string) => {
    names.push(name)
    return '([^/]+)'
  })
  const found = new RegExp(`^${pattern}$`).exec(normalisePath(pathname))
  if (!found) return null
  return Object.fromEntries(names.map((name, i) => [name, found[i + 1] ?? '']))
}

export interface TestResponse<T = unknown> {
  status: number
  headers: Headers
  body: T
}

export interface RequestOptions {
  body?: unknown
  /** Raw body, sent as-is (malformed JSON, multipart uploads). */
  rawBody?: string | Uint8Array | FormData
  headers?: Record<string, string>
  ip?: string
}

export { SESSION_COOKIE as SESSION_COOKIE_NAME } from '../../../server/utils/session'

export const TEST_SESSION_PASSWORD = 'a-test-only-session-seal-password-of-sufficient-length'

/** Response bodies default to `any` so tests can poke at them without casts. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any

/**
 * Calls the route handlers in-process with a web-standard event, the way Nitro does,
 * against an injected database. A tiny cookie jar carries the session between calls.
 */
export class ApiClient {
  readonly cookies = new Map<string, string>()
  private routes = listRouteFiles().sort(byRouterPriority)

  constructor(private readonly db: Db) {}

  async request<T = Loose>(
    method: string,
    url: string,
    options: RequestOptions = {},
  ): Promise<TestResponse<T>> {
    const full = new URL(url, 'http://localhost')
    let params: Record<string, string> | null = null
    let route: RouteFile | undefined
    for (const candidate of this.routes) {
      params = matchRoute(candidate, method, full.pathname)
      if (params) {
        route = candidate
        break
      }
    }
    if (!route || !params) throw new Error(`No route file for ${method} ${full.pathname}`)

    const headers = new Headers(options.headers)
    if (this.cookies.size > 0) {
      headers.set('cookie', [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '))
    }
    let body: RequestOptions['rawBody'] = options.rawBody
    if (options.body !== undefined) {
      body = JSON.stringify(options.body)
      headers.set('content-type', 'application/json')
    }
    const req = new Request(full, { method, headers, body })
    Object.defineProperty(req, 'ip', { value: options.ip ?? '203.0.113.1' })

    const context: AppRequestContext & { params: Record<string, string> } = {
      params,
      db: this.db,
      sessionConfig: { password: TEST_SESSION_PASSWORD, cookie: { secure: false } },
    }
    const event = {
      req,
      url: full,
      res: { status: 200, headers: new Headers() },
      context,
    } as unknown as RequestEvent

    const module = (await import(join(apiDir, route.file))) as { default: ApiEventHandler<never> }
    const result = await module.default(event)
    this.storeCookies(event.res.headers)
    return { status: event.res.status ?? 200, headers: event.res.headers, body: result as T }
  }

  get<T = Loose>(url: string, options?: RequestOptions) {
    return this.request<T>('GET', url, options)
  }

  post<T = Loose>(url: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>('POST', url, { ...options, body })
  }

  put<T = Loose>(url: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>('PUT', url, { ...options, body })
  }

  patch<T = Loose>(url: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>('PATCH', url, { ...options, body })
  }

  delete<T = Loose>(url: string, options?: RequestOptions) {
    return this.request<T>('DELETE', url, options)
  }

  private storeCookies(headers: Headers) {
    for (const cookie of headers.getSetCookie()) {
      const [pair, ...attributes] = cookie.split(';')
      const separator = pair!.indexOf('=')
      const name = pair!.slice(0, separator).trim()
      const value = pair!.slice(separator + 1).trim()
      const expired = attributes.some((a) => /^\s*max-age=0\s*$/i.test(a))
      if (expired || value === '') this.cookies.delete(name)
      else this.cookies.set(name, value)
    }
  }
}

let signUps = 0

/**
 * Registers a user through the API (from its own address, so the sign-up limit never trips) and
 * returns a client signed in as them. With `role`, the role is set before signing in again.
 */
export async function signedInClient(
  db: Db,
  username: string,
  role?: 'user' | 'moderator' | 'admin',
): Promise<ApiClient & { userId: string }> {
  const api = new ApiClient(db)
  const ip = `198.51.100.${(signUps++ % 250) + 1}`
  const password = 'a long enough test password'
  const res = await api.post('/api/v1/auth/register', { username, password }, { ip })
  if (res.status !== 201) throw new Error(`Sign-up failed: ${JSON.stringify(res.body)}`)
  if (role && role !== 'user') {
    const { users } = await import('../../../server/db/schema')
    const { eq } = await import('drizzle-orm')
    db.update(users).set({ role }).where(eq(users.id, res.body.user.id)).run()
    await api.post('/api/v1/auth/login', { username, password }, { ip })
  }
  return Object.assign(api, { userId: res.body.user.id as string })
}

/** Legal, unbanned main-deck cards for a warlord, picked with the builder's own card filter. */
export async function fillDeck(
  api: ApiClient,
  warlord: string,
  options: { ally?: string; count?: number; exclude?: string[] } = {},
): Promise<{ slug: string; quantity: number }[]> {
  let remaining = options.count ?? 42
  const lines: { slug: string; quantity: number }[] = []
  for (let page = 1; remaining > 0; page++) {
    const params = new URLSearchParams({
      warlord,
      type: 'army,event,support,attachment',
      isPledge: 'false',
      pageSize: '100',
      page: String(page),
      ...(options.ally ? { ally: options.ally } : {}),
    })
    const res = await api.get(`/api/v1/cards/legal?${params}`)
    if (res.status !== 200 || res.body.items.length === 0) {
      throw new Error(`Not enough legal cards for ${warlord}`)
    }
    for (const item of res.body.items) {
      if (remaining === 0) break
      if (item.warnings.length > 0 || options.exclude?.includes(item.card.slug)) continue
      const quantity = Math.min(item.maxCopies, remaining)
      lines.push({ slug: item.card.slug, quantity })
      remaining -= quantity
    }
  }
  return lines
}
