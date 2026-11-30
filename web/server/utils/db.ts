import type { RequestEvent } from 'nuxt/server'
import { createDb, type Db } from '../db/client'
import { appContext } from './context'

let instance: Db | undefined

/** The application's database connection (one per server process). */
export function useDb(): Db {
  instance ??= createDb(process.env.DATABASE_URL ?? '.data/conquest.sqlite')
  return instance
}

/**
 * The database for a request: `event.context.db` when something (a test, or later a
 * per-request transaction) has put one there, otherwise the process-wide connection.
 */
export function getDb(event: Pick<RequestEvent, 'context'>): Db {
  return appContext(event).db ?? useDb()
}
