import { migrateDb } from '../db/client'

/** Applies pending migrations when the server starts. */
export default defineNitroPlugin(() => {
  migrateDb(useDb())
})
