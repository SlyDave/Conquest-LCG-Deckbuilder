/**
 * Faction skins: the shape layer on top of the colour themes (themes.ts). A theme changes
 * colours; a skin changes the furniture: wordmark, divider glyphs, screen displays, plate
 * textures, borders, buttons and heading font. Several themes share one skin (all six Ork
 * clans use the `ork` skin; every Space Marine chapter, Astra Militarum and the default
 * gunmetal theme use `imperial`, the base look).
 *
 * The applied skin lives on <html data-skin="..."> next to data-theme, rendered on the
 * server from the `theme` cookie, so there is no flash. See app/components/skins/README.md
 * for how to add or finish a skin.
 */

export const SKIN_IDS = [
  'imperial',
  'ork',
  'necron',
  'tyranid',
  'chaos',
  'dark-eldar',
  'eldar',
  'tau',
] as const

export type SkinId = (typeof SKIN_IDS)[number]

export const DEFAULT_SKIN: SkinId = 'imperial'

export interface SkinSpec {
  id: SkinId
  label: string
  /** One line on the look, shown in the style guide. */
  look: string
}

export const SKINS: SkinSpec[] = [
  {
    id: 'imperial',
    label: 'Imperial',
    look: 'Riveted gunmetal plates, gilt rules, skull and cog glyphs, green cogitator screens.',
  },
  {
    id: 'ork',
    label: 'Ork kustom',
    look: 'Scrap-heap wordmark, bolted rusty plates, checks and dags, cracked glitching screens.',
  },
  { id: 'necron', label: 'Necron', look: 'Living metal and tomb glyphs (not yet styled).' },
  { id: 'tyranid', label: 'Tyranid', look: 'Chitin and sinew (not yet styled).' },
  { id: 'chaos', label: 'Chaos', look: 'Brass, spikes and warp light (not yet styled).' },
  { id: 'dark-eldar', label: 'Dark Eldar', look: 'Bladed and barbed (not yet styled).' },
  { id: 'eldar', label: 'Eldar', look: 'Wraithbone curves and runes (not yet styled).' },
  { id: 'tau', label: "T'au", look: 'Clean panels and sept markings (not yet styled).' },
]

/**
 * Themes that do not use the imperial skin. Every theme not listed here is imperial, so new
 * chapter or regiment themes need no entry.
 */
export const THEME_SKINS: Readonly<Record<string, SkinId>> = {
  goffs: 'ork',
  'evil-sunz': 'ork',
  'bad-moons': 'ork',
  deathskulls: 'ork',
  'blood-axes': 'ork',
  snakebites: 'ork',
  necrons: 'necron',
  tyranids: 'tyranid',
  chaos: 'chaos',
  'dark-eldar': 'dark-eldar',
  eldar: 'eldar',
  tau: 'tau',
}

export function isSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && (SKIN_IDS as readonly string[]).includes(value)
}

/** The skin a colour theme wears (imperial for unknown ids). */
export function skinForTheme(themeId: string | null | undefined): SkinId {
  return (themeId && THEME_SKINS[themeId]) || DEFAULT_SKIN
}

export function skinById(id: string): SkinSpec {
  return SKINS.find((s) => s.id === id) ?? SKINS[0]!
}

/**
 * The parts a skin may replace, by file name in app/components/skins/<skin>/<Part>.vue.
 * Missing parts fall back to the imperial markup in the shared component.
 */
export const SKIN_PARTS = ['Wordmark', 'Glyph', 'ScreenOverlay', 'PlateDecor', 'Loader'] as const
export type SkinPart = (typeof SKIN_PARTS)[number]
