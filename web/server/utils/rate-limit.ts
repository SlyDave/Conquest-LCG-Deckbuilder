import { getRequestIP, useRuntimeConfig, type RequestEvent } from 'nuxt/server'
import { problems } from './problem'

export interface RateLimitRule {
  /** Name of the bucket, e.g. `auth:login`. Each name counts separately. */
  name: string
  /** Most requests allowed per client within the window. */
  limit: number
  windowMs: number
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  /** Seconds until the oldest counted request leaves the window. */
  retryAfter: number
}

/**
 * Sliding-window rate limiter kept in process memory: fine for one server process (the
 * deployment model for SQLite). Each key keeps the timestamps of its requests in the window.
 */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>()
  private lastSweep = 0

  constructor(private readonly now: () => number = Date.now) {}

  hit(rule: RateLimitRule, client: string): RateLimitResult {
    const now = this.now()
    this.sweep(now, rule.windowMs)
    const key = `${rule.name}\u0000${client}`
    const recent = (this.hits.get(key) ?? []).filter((t) => t > now - rule.windowMs)
    if (recent.length >= rule.limit) {
      this.hits.set(key, recent)
      const oldest = recent[0] ?? now
      return {
        allowed: false,
        remaining: 0,
        retryAfter: Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000)),
      }
    }
    recent.push(now)
    this.hits.set(key, recent)
    return { allowed: true, remaining: rule.limit - recent.length, retryAfter: 0 }
  }

  reset(): void {
    this.hits.clear()
  }

  /** Drops idle keys now and then so memory stays bounded. */
  private sweep(now: number, windowMs: number) {
    if (now - this.lastSweep < 60_000) return
    this.lastSweep = now
    for (const [key, times] of this.hits) {
      if ((times.at(-1) ?? 0) <= now - windowMs) this.hits.delete(key)
    }
  }
}

export const rateLimiter = new RateLimiter()

export const RATE_LIMITS = {
  login: { name: 'auth:login', limit: 10, windowMs: 15 * 60_000 },
  register: { name: 'auth:register', limit: 5, windowMs: 60 * 60_000 },
  commentPerMinute: { name: 'comment:minute', limit: 5, windowMs: 60_000 },
  commentPerHour: { name: 'comment:hour', limit: 30, windowMs: 60 * 60_000 },
  deckCreate: { name: 'deck:create', limit: 60, windowMs: 60 * 60_000 },
  deckImport: { name: 'deck:import', limit: 30, windowMs: 60_000 },
  avatar: { name: 'avatar:upload', limit: 10, windowMs: 60 * 60_000 },
  /** One counted view per client and card each hour; extra views are ignored, not refused. */
  cardView: { name: 'card:view', limit: 1, windowMs: 60 * 60_000 },
} satisfies Record<string, RateLimitRule>

/**
 * The client's IP address. `X-Forwarded-For` is trusted only when `NUXT_TRUST_PROXY=true`
 * (set it behind a reverse proxy you control).
 */
export function clientAddress(event: RequestEvent): string {
  const trustProxy = String(useRuntimeConfig().trustProxy ?? '') === 'true'
  const fromRequest = getRequestIP(event, { xForwardedFor: trustProxy })
  if (fromRequest) return fromRequest
  // Under Nitro's Node-style server the socket address is on the underlying h3 event.
  const node = (event as { node?: { req?: { socket?: { remoteAddress?: string } } } }).node
  // Unknown under some runtimes (Bun reports no address): all such clients share a bucket.
  return node?.req?.socket?.remoteAddress || 'unknown'
}

/** Counts this request against a rule; throws a 429 problem once the client is over it. */
export function enforceRateLimit(
  event: RequestEvent,
  rule: RateLimitRule,
  limiter: RateLimiter = rateLimiter,
): void {
  const result = limiter.hit(rule, clientAddress(event))
  if (!result.allowed) throw problems.rateLimited(result.retryAfter)
}

/** Counts a signed-in user's request against a rule (per account rather than per address). */
export function enforceUserRateLimit(
  userId: string,
  rules: readonly RateLimitRule[],
  limiter: RateLimiter = rateLimiter,
): void {
  for (const rule of rules) {
    const result = limiter.hit(rule, `user:${userId}`)
    if (!result.allowed) throw problems.rateLimited(result.retryAfter)
  }
}
