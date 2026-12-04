/**
 * Faction skins: the shape layer on top of the colour themes (themes.ts). A theme changes
 * colours; a skin changes the furniture: wordmark, divider glyphs, screen displays, plate
 * textures, borders, buttons and heading font. Several themes share one skin (all six Ork
 * clans use the `ork` skin; every Space Marine chapter, including the default Ultramarines, and
 * Astra Militarum use `imperial`, the base look).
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
  {
    id: 'necron',
    label: 'Necron',
    look: 'Necrodermis plates, stepped gauss-green brackets, tomb-glyph rules and glyph-framed screens.',
  },
  {
    id: 'tyranid',
    label: 'Tyranid',
    look: 'Bone carapace on veined flesh, sinew rules, ichor drips, screens that are living eyes.',
  },
  {
    id: 'chaos',
    label: 'Chaos',
    look: 'Black iron and brass, spiked rules, eight-pointed stars, staring screens that warp.',
  },
  {
    id: 'dark-eldar',
    label: 'Dark Eldar',
    look: 'Blade-cut plates and hooked barbs, thorned edges, spire skyline, dark crystal screens.',
  },
  {
    id: 'eldar',
    label: 'Eldar',
    look: 'Leaf-shaped wraithbone plates, spirit stones, path runes, psychic crystal screens.',
  },
  {
    id: 'tau',
    label: "T'au",
    look: 'Smooth rounded plates, panel lines, sept-ochre stripes, drone glyphs and holographic screens.',
  },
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
