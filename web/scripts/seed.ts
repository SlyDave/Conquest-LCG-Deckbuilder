/** Applies migrations and loads the reference data. Usage: bun scripts/seed.ts */
import { resolve } from 'node:path'
import { createDb, migrateDb } from '../server/db/client'
import { readSeedData } from '../server/db/seed/files'
import { loadSeedData } from '../server/db/seed/load'

const db = createDb(process.env.DATABASE_URL ?? '.data/conquest.sqlite')
migrateDb(db)
const summary = loadSeedData(db, await readSeedData(resolve(process.env.DATA_DIR ?? 'data')))
console.log('Seeded reference data:', summary)
