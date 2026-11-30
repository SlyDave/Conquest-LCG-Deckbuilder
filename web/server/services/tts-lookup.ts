import { resolve } from 'node:path'
import { readTtsLookup, seedTtsEntry } from '../db/seed/files'
import type { z } from 'zod'

export type TtsCardData = z.infer<typeof seedTtsEntry>
export type TtsLookup = ReadonlyMap<string, TtsCardData>

let cached: Promise<TtsLookup> | undefined

/**
 * Tabletop Simulator data per card slug (image links, TTS ids, sizes), from
 * `data/seed/tts.json`. Read once per process.
 */
export function getTtsLookup(dataDir = process.env.DATA_DIR ?? 'data'): Promise<TtsLookup> {
  cached ??= readTtsLookup(resolve(dataDir)).then((raw) => {
    const map = new Map<string, TtsCardData>()
    for (const [slug, value] of Object.entries(raw)) {
      const entry = seedTtsEntry.safeParse(value)
      if (entry.success) map.set(slug, entry.data)
    }
    return map
  })
  return cached
}
