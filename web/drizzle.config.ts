import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'sqlite',
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dbCredentials: { url: process.env.DATABASE_URL ?? '.data/conquest.sqlite' },
  casing: 'snake_case',
  strict: true,
  verbose: true,
})
