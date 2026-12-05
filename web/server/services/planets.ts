import { asc, eq, inArray, or } from 'drizzle-orm'
import type { PlanetDetail, PlanetSummary } from '../../shared/api/planets'
import type { Db } from '../db/client'
import { cycles, packs, planets } from '../db/schema'
import { cycleRef } from './cards'
import { loadRulings } from './rulings'

function planetQuery(db: Db) {
  return db
    .select({
      planet: planets,
      cycleSlug: cycles.slug,
      cycleName: cycles.name,
      cycleSource: cycles.source,
      packSlug: packs.slug,
      packName: packs.name,
    })
    .from(planets)
    .innerJoin(cycles, eq(cycles.id, planets.cycleId))
    .leftJoin(packs, eq(packs.id, planets.packId))
}

type PlanetRow = Awaited<ReturnType<ReturnType<typeof planetQuery>['all']>>[number]

function toSummary(row: PlanetRow): PlanetSummary {
  const { planet } = row
  return {
    id: planet.id,
    slug: planet.slug,
    name: planet.name,
    sector: planet.sector,
    icons: {
      material: planet.material,
      technology: planet.technology,
      strongpoint: planet.strongpoint,
    },
    resources: planet.resources,
    cards: planet.cards,
    cycle: cycleRef({ slug: row.cycleSlug, name: row.cycleName, source: row.cycleSource }),
    pack: row.packSlug && row.packName ? { slug: row.packSlug, name: row.packName } : null,
  }
}

export function listPlanets(
  db: Db,
  filter: { cycle?: string[]; pack?: string[] } = {},
): PlanetSummary[] {
  const query = planetQuery(db)
  const where = filter.cycle
    ? inArray(cycles.slug, filter.cycle)
    : filter.pack
      ? inArray(packs.slug, filter.pack)
      : undefined
  const rows = (where ? query.where(where) : query)
    .orderBy(asc(cycles.releaseOrder), asc(planets.name))
    .all()
  return rows.map(toSummary)
}

export function getPlanetDetail(db: Db, slugOrCode: string): PlanetDetail | null {
  const row = planetQuery(db)
    .where(or(eq(planets.slug, slugOrCode), eq(planets.legacyCode, slugOrCode)))
    .orderBy(asc(planets.slug))
    .all()
    .sort((a, b) => Number(b.planet.slug === slugOrCode) - Number(a.planet.slug === slugOrCode))[0]
  if (!row) return null
  return {
    ...toSummary(row),
    text: row.planet.text,
    commitText: row.planet.commitText,
    legacyCode: row.planet.legacyCode,
    ...loadRulings(db, { planetId: row.planet.id }),
  }
}
