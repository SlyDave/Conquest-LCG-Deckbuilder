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
  /** Raw body text, sent as-is (for malformed JSON). */
  rawBody?: string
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
  private routes = listRouteFiles()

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
    let body: string | undefined = options.rawBody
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
