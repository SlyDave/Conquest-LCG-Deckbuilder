import { z } from 'zod'
import { CARD_TYPES, FACTIONS, LOYALTIES, USER_ROLES } from '../domain'
import { FORMAT_SLUGS } from '../rules/formats'
import { component } from './registry'

export const Slug = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Must be a lower-case slug, e.g. captain-cato-sicarius')

export const Faction = component('Faction', z.enum(FACTIONS))
export const Loyalty = component('Loyalty', z.enum(LOYALTIES))
export const CardType = component('CardType', z.enum(CARD_TYPES))
export const UserRole = component('UserRole', z.enum(USER_ROLES))
export const FormatSlug = component('FormatSlug', z.enum(FORMAT_SLUGS))

/**
 * A query parameter that may be repeated (`?faction=orks&faction=tau`) or comma-separated
 * (`?faction=orks,tau`); either way the handler receives an array.
 */
export function multiValue<T extends z.ZodType>(item: T) {
  return z.preprocess((value) => {
    if (value === undefined || value === null || value === '') return undefined
    const list = (Array.isArray(value) ? value : [value])
      .flatMap((v) => String(v).split(','))
      .map((v) => v.trim())
      .filter(Boolean)
    return list.length > 0 ? list : undefined
  }, z.array(item).max(50).optional())
}

/** `true`/`false` (also `1`/`0`, `yes`/`no`) in a query string. */
export const queryBoolean = () => z.stringbool().optional()

/** A non-negative integer in a query string. */
export const queryInt = () => z.coerce.number().int().min(0).max(999).optional()

export const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1).describe('1-based page number'),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(50)
    .describe('Items per page (at most 100)'),
}

/** The envelope for paginated lists. */
export function paginated<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int().describe('Total matching items across all pages'),
  })
}

export const PackRef = component(
  'PackRef',
  z.object({ slug: z.string(), name: z.string() }),
  'A pack, by slug and name.',
)
export const CycleRef = component(
  'CycleRef',
  z.object({
    slug: z.string(),
    name: z.string(),
    official: z.boolean().describe('Published by Fantasy Flight Games'),
    source: z
      .string()
      .nullable()
      .describe('Who published an unofficial cycle, e.g. `Apoka`; null for official cycles'),
  }),
  'A cycle, by slug and name, with who published it.',
)

export const Timestamp = z.iso.datetime().describe('ISO 8601 date-time (UTC)')
