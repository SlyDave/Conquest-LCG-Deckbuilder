import { resolve } from 'node:path'
import { migrateDb } from '../db/client'
import { readSeedData } from '../db/seed/files'
import { loadSeedData } from '../db/seed/load'

/** Applies pending migrations and refreshes the card reference data when the server starts. */
export default defineNitroPlugin(async () => {
  const db = useDb()
  migrateDb(db)
  if (process.env.SEED_ON_START !== 'false') {
    const summary = loadSeedData(db, await readSeedData(resolve(process.env.DATA_DIR ?? 'data')))
    console.info('[seed] reference data loaded', summary)
  }
})
