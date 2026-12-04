import { describe, expect, it } from 'vitest'
import { sql } from 'drizzle-orm'
import { createDb, migrateDb } from '../../server/db/client'
import { cycles, users } from '../../server/db/schema'

describe('database', () => {
  it('applies all migrations to a fresh database', () => {
    const db = createDb(':memory:')
    migrateDb(db)
    const tables = db.all<{ name: string }>(
      sql`select name from sqlite_master where type = 'table' order by name`,
    )
    const names = tables.map((t) => t.name)
    expect(names).toContain('cards')
    expect(names).toContain('cards_fts')
    expect(names).toContain('decks')
  })

  it('generates UUIDv7 primary keys', () => {
    const db = createDb(':memory:')
    migrateDb(db)
    const [row] = db
      .insert(cycles)
      .values({ slug: 'core', name: 'Core Set', releaseOrder: 0 })
      .returning()
      .all()
    expect(row?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('treats usernames as unique regardless of case', () => {
    const db = createDb(':memory:')
    migrateDb(db)
    db.insert(users).values({ username: 'Dave' }).run()
    expect(() => db.insert(users).values({ username: 'dave' }).run()).toThrow()
  })
})
