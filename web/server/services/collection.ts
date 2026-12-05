import { asc, eq, inArray } from 'drizzle-orm'
import type { Collection, OwnedPack } from '../../shared/api/collection'
import type { Db } from '../db/client'
import { packs, userPacks } from '../db/schema'
import { problems } from '../utils/problem'

/** The packs a user owns, in release order. */
export function getCollection(db: Db, userId: string): Collection {
  const rows = db
    .select({ slug: packs.slug, quantity: userPacks.quantity })
    .from(userPacks)
    .innerJoin(packs, eq(packs.id, userPacks.packId))
    .where(eq(userPacks.userId, userId))
    .orderBy(asc(packs.releaseOrder), asc(packs.name))
    .all()
  return { packs: rows }
}

/** Replaces a user's collection with the packs given. Unknown pack slugs are refused. */
export function replaceCollection(db: Db, userId: string, owned: readonly OwnedPack[]): Collection {
  const slugs = owned.map((p) => p.slug)
  const ids = new Map(
    slugs.length === 0
      ? []
      : db
          .select({ id: packs.id, slug: packs.slug })
          .from(packs)
          .where(inArray(packs.slug, slugs))
          .all()
          .map((p) => [p.slug, p.id]),
  )
  const unknown = owned.flatMap((p, i) => (ids.has(p.slug) ? [] : [{ ...p, i }]))
  if (unknown.length > 0) {
    throw problems.validation(
      unknown.map((p) => ({
        location: 'body' as const,
        path: `packs.${p.i}.slug`,
        message: `There is no pack “${p.slug}”.`,
        code: 'unknown_pack',
      })),
      'Some of the packs do not exist.',
    )
  }
  db.transaction((tx) => {
    tx.delete(userPacks).where(eq(userPacks.userId, userId)).run()
    if (owned.length > 0) {
      tx.insert(userPacks)
        .values(owned.map((p) => ({ userId, packId: ids.get(p.slug)!, quantity: p.quantity })))
        .run()
    }
  })
  return getCollection(db, userId)
}
