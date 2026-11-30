import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq, sql } from 'drizzle-orm'
import { createDb, migrateDb, type Db } from '../../server/db/client'
import { parseBanList, parseRulesFile, readSeedData } from '../../server/db/seed/files'
import { SeedError, loadSeedData } from '../../server/db/seed/load'
import { cards, signatureSquads } from '../../server/db/schema'

const dataDir = resolve(import.meta.dirname, '../../data')

describe('seed file parsing', () => {
  it('parses rules files with headers', () => {
    const parsed = parseRulesFile('question: Why?\nrelated: a, b\n---\nBecause.\n')
    expect(parsed).toEqual({ headers: { question: 'Why?', related: 'a, b' }, body: 'Because.' })
  })

  it('parses rules files without headers', () => {
    expect(parseRulesFile('Just text.\n')).toEqual({ headers: {}, body: 'Just text.' })
  })

  it('reads slugs from the ban list bullets', () => {
    const list = parseBanList(
      '---\nformat: Standard\nupdated: 2026-11-30\n---\n\n- Doom `doom`\n- Gun Drones `gun-drones`\n',
    )
    expect(list).toMatchObject({
      format: 'Standard',
      updated: '2026-11-30',
      slugs: ['doom', 'gun-drones'],
    })
    expect(list.entries[0]).toEqual({
      slug: 'doom',
      category: null,
      explanation: null,
      reason: null,
    })
  })

  it('reads the banning card, its explanation and per-card reasons from sections', () => {
    const list = parseBanList(
      [
        '---',
        'format: apoka',
        '---',
        '# Ban list',
        'Intro text that belongs to no section.',
        '## First Dawn',
        'Removes these cards',
        'when they enter play.',
        '',
        '- Doom `doom` — Too strong a board wipe.',
        '- Gun Drones `gun-drones`',
        '## Last Dawn',
        'Cannot be played.',
        '- Sowing Chaos `sowing-chaos`',
      ].join('\n'),
    )
    expect(list.slugs).toEqual(['doom', 'gun-drones', 'sowing-chaos'])
    expect(list.entries).toEqual([
      {
        slug: 'doom',
        category: 'First Dawn',
        explanation: 'Removes these cards when they enter play.',
        reason: 'Too strong a board wipe.',
      },
      {
        slug: 'gun-drones',
        category: 'First Dawn',
        explanation: 'Removes these cards when they enter play.',
        reason: null,
      },
      {
        slug: 'sowing-chaos',
        category: 'Last Dawn',
        explanation: 'Cannot be played.',
        reason: null,
      },
    ])
  })

  it('keeps all 15 cards of the real ban list, each under its Cycle card', async () => {
    const { banlist } = await readSeedData(dataDir)
    expect(banlist.slugs).toHaveLength(15)
    expect(new Set(banlist.entries.map((e) => e.category))).toEqual(
      new Set(['First Dawn', 'Last Dawn', 'Virgin Dusk']),
    )
    expect(banlist.entries.every((e) => e.explanation)).toBe(true)
  })
})

describe('loading the real seed data', () => {
  let db: Db
  let summary: ReturnType<typeof loadSeedData>

  beforeAll(async () => {
    db = createDb(':memory:')
    migrateDb(db)
    summary = loadSeedData(db, await readSeedData(dataDir))
  })

  it('loads every card, planet and ruling', () => {
    expect(summary.cards).toBe(1054)
    expect(summary.planets).toBe(70)
    expect(summary.errata).toBe(22)
    expect(summary.bans).toBe(15)
  })

  it('gives every warlord an 8-card signature squad', () => {
    const rows = db
      .select({ slug: cards.slug, total: sql<number>`sum(${signatureSquads.quantity})` })
      .from(cards)
      .leftJoin(signatureSquads, eq(signatureSquads.warlordId, cards.id))
      .where(eq(cards.type, 'warlord'))
      .groupBy(cards.id)
      .all()
    expect(rows).toHaveLength(55)
    expect(rows.filter((r) => r.total !== 8)).toEqual([])
  })

  it('is idempotent', async () => {
    const again = loadSeedData(db, await readSeedData(dataDir))
    expect(again).toEqual(summary)
    expect(
      db
        .select({ n: sql<number>`count(*)` })
        .from(cards)
        .get()?.n,
    ).toBe(1054)
  })

  it('finds cards by slug and by name through full-text search', () => {
    const search = (q: string) =>
      db
        .all<{ slug: string }>(
          sql`select slug from cards_fts where cards_fts match ${q} order by rank`,
        )
        .map((r) => r.slug.replaceAll(' ', '-'))
    expect(search('"sicariuss chosen"')).toContain('sicariuss-chosen')
    expect(search('name:"Sicarius"')).toContain('captain-cato-sicarius')
    expect(search('ulthwe')).toContain('ulthwe-spirit-stone')
  })

  it('refuses a cycle whose source does not match whether FFG published it', async () => {
    const data = await readSeedData(dataDir)
    const fresh = () => {
      const db = createDb(':memory:')
      migrateDb(db)
      return db
    }
    const official = data.cycles.map((c) => (c.slug === 'core-set' ? { ...c, source: 'Apoka' } : c))
    expect(() => loadSeedData(fresh(), { ...data, cycles: official })).toThrow(SeedError)
    const sourceless = data.cycles.map((c) =>
      c.slug === 'navida-prime-cycle' ? { ...c, source: null } : c,
    )
    expect(() => loadSeedData(fresh(), { ...data, cycles: sourceless })).toThrow(/needs a source/)
  })
})
