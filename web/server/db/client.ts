import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { migrate } from 'drizzle-orm/bun-sqlite/migrator'
import * as schema from './schema'

export type Db = ReturnType<typeof createDb>

/** Opens (and creates if needed) a SQLite database with sensible pragmas. */
export function createDb(url: string) {
  if (url !== ':memory:') mkdirSync(dirname(resolve(url)), { recursive: true })
  const sqlite = new Database(url, { create: true, strict: true })
  sqlite.exec('PRAGMA journal_mode = WAL;')
  sqlite.exec('PRAGMA foreign_keys = ON;')
  sqlite.exec('PRAGMA busy_timeout = 5000;')
  sqlite.exec('PRAGMA synchronous = NORMAL;')
  return drizzle({ client: sqlite, schema })
}

export function migrateDb(db: Db, migrationsFolder = defaultMigrationsFolder()) {
  migrate(db, { migrationsFolder })
}

export function defaultMigrationsFolder() {
  return process.env.MIGRATIONS_DIR ?? resolve(process.cwd(), 'server/db/migrations')
}
