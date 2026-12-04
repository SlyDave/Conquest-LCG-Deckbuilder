import type { RequestEvent, SessionConfig } from 'nuxt/server'
import type { Db } from '../db/client'

/**
 * Per-request overrides on `event.context`. Nothing sets them in production; tests (and,
 * later, anything that wants a per-request transaction) put them there to swap dependencies.
 */
export interface AppRequestContext {
  /** Replaces the process-wide database. */
  db?: Db
  /** Replaces the session cookie settings (tests pass an explicit seal password). */
  sessionConfig?: SessionConfig
}

export function appContext(event: Pick<RequestEvent, 'context'>): AppRequestContext {
  return event.context as AppRequestContext
}
