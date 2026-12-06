/**
 * The single source of truth for card, planet and card-back image URLs.
 *
 * scripts/build-images.ts converts data/images/<kind>/<name>.jpg into content-hashed WebP
 * files served from /images/ with an immutable, year-long cache, and writes a manifest
 * mapping "<kind>/<name>" → hash. URLs look like:
 *
 *   /images/cards/aunlen.bloodied.920f2c86da.full.webp
 *
 * Always build image URLs through these helpers (never hard-code /images/... paths), so a
 * changed image gets a new URL and long caching stays safe.
 */
import manifestData from '#image-manifest'

/** `packs` is box art, keyed by pack slug; it is optional, so check `hasCardImage` first. */
export type ImageKind = 'cards' | 'planets' | 'backs' | 'packs'
export type CardImageSize = 'thumb' | 'full'
export type CardImageVariant = 'front' | 'bloodied' | 'errata-apoka'

export const CARD_IMAGE_WIDTHS: Record<CardImageSize, number> = { thumb: 240, full: 730 }
/** Cards are 5:7 (63 × 88 mm). */
export const CARD_ASPECT = { width: 5, height: 7 } as const

export type ImageManifest = Readonly<Record<string, string>>

export interface CardImageOptions {
  size?: CardImageSize
  variant?: CardImageVariant
  kind?: ImageKind
}

function manifestKey(slug: string, variant: CardImageVariant, kind: ImageKind): string {
  return variant === 'front' ? `${kind}/${slug}` : `${kind}/${slug}.${variant}`
}

/** Builds resolvers over a manifest (exported separately so tests can supply their own). */
export function createCardImageResolver(manifest: ImageManifest) {
  function has(slug: string, options: Omit<CardImageOptions, 'size'> = {}): boolean {
    return manifestKey(slug, options.variant ?? 'front', options.kind ?? 'cards') in manifest
  }

  /** URL for one image, or null when the manifest has no such image. */
  function url(slug: string, options: CardImageOptions = {}): string | null {
    const { size = 'thumb', variant = 'front', kind = 'cards' } = options
    const key = manifestKey(slug, variant, kind)
    const hash = manifest[key]
    return hash ? `/images/${key}.${hash}.${size}.webp` : null
  }

  /** `srcset` covering both sizes, or null when the image is missing. */
  function srcset(slug: string, options: Omit<CardImageOptions, 'size'> = {}): string | null {
    const thumb = url(slug, { ...options, size: 'thumb' })
    const full = url(slug, { ...options, size: 'full' })
    return thumb && full
      ? `${thumb} ${CARD_IMAGE_WIDTHS.thumb}w, ${full} ${CARD_IMAGE_WIDTHS.full}w`
      : null
  }

  return { has, url, srcset }
}

const resolver = createCardImageResolver(manifestData as ImageManifest)

/** e.g. cardImageUrl('aunlen', { size: 'full', variant: 'bloodied' }) */
export const cardImageUrl = resolver.url
export const cardImageSrcset = resolver.srcset
export const hasCardImage = resolver.has
