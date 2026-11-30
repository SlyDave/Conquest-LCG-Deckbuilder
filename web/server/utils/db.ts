import { createDb, type Db } from '../db/client'

let instance: Db | undefined

/** The application's database connection (one per server process). */
export function useDb(): Db {
  instance ??= createDb(process.env.DATABASE_URL ?? '.data/conquest.sqlite')
  return instance
}
