/**
 * Site colour themes: the default gunmetal-and-gilt look plus one scheme per faction, per
 * listed Space Marine chapter and per listed Ork clan. Each entry records the canonical
 * colours (Citadel paint names where Games Workshop publishes them) and the sources used.
 *
 * The palettes themselves (11-step scales, surfaces, text and contrast fixes) are derived in
 * theme-palette.ts and written to assets/css/themes.css by scripts/build-themes.ts.
 * The applied theme lives on <html data-theme="..."> and in the `theme` cookie.
 */

export type ThemeGroup = 'general' | 'chapters' | 'clans' | 'factions'

export const THEME_GROUPS: { id: ThemeGroup; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'chapters', label: 'Space Marine chapters' },
  { id: 'clans', label: 'Ork clans' },
  { id: 'factions', label: 'Factions' },
]

/** A base colour and the shade (0 = 50 … 10 = 950) it sits at in its generated scale. */
export interface ScaleSpec {
  hex: string
  at: number
}

export interface ThemeSpec {
  id: string
  label: string
  group: ThemeGroup
  /** One line on the colour scheme, shown in the style guide. */
  scheme: string
  sources: string[]
  /** Primary accent: buttons, links, focus. Replaces the ultramarine scale. */
  accent: ScaleSpec
  /** Trim: gilt rules, plate edges, eyebrows, icons. Replaces the gilt scale. */
  trim: ScaleSpec
  /** Glow: lenses, power fields, focus rings in dark mode. Replaces the plasma scale. */
  glow: ScaleSpec
  /** OKLCH hue and chroma used to tint the gunmetal (dark) and parchment (light) surfaces. */
  surface: { hue: number; chroma: number; lightHue?: number; lightChroma?: number }
  /** Bright accent (yellow, bone, silver): fill buttons with the light shade and dark ink. */
  bright?: boolean
}

const LEX = 'https://wh40k.lexicanum.com/wiki/'
const WHC_NIDS =
  'https://www.warhammer-community.com/en-gb/articles/0AHSdhFY/batch-paint-your-favourite-tyranids-with-painting-guides-for-five-notorious-hive-fleets/'
const WHC_LEGIONS =
  'https://www.warhammer-community.com/en-gb/articles/6qpc8cnl/grotmas-calendar-day-3-loyalist-legion-painting-guide/'

export const DEFAULT_THEME = 'default'

export const THEMES: ThemeSpec[] = [
  {
    id: 'default',
    label: 'Gunmetal (default)',
    group: 'general',
    scheme: 'Scratched gunmetal plates, tarnished gold trim, ultramarine enamel, plasma glow.',
    sources: [],
    accent: { hex: '#275da0', at: 6 },
    trim: { hex: '#bb9a68', at: 4 },
    glow: { hex: '#9fe8ff', at: 3 },
    surface: { hue: 250, chroma: 0.005 },
  },

  // Space Marine chapters
  {
    id: 'ultramarines',
    label: 'Ultramarines',
    group: 'chapters',
    scheme: 'Macragge Blue armour, Retributor gold trim, white Ultima and red lenses.',
    sources: [`${LEX}Ultramarines`, 'https://goonhammer.com/how-to-paint-everything-ultramarines'],
    accent: { hex: '#0d407f', at: 7 },
    trim: { hex: '#c9a144', at: 4 },
    glow: { hex: '#a8c8ff', at: 3 },
    surface: { hue: 255, chroma: 0.03, lightHue: 85, lightChroma: 0.03 },
  },
  {
    id: 'blood-angels',
    label: 'Blood Angels',
    group: 'chapters',
    scheme: 'Mephiston Red armour, gold aquilas and wings, black Death Company trim.',
    sources: [`${LEX}Blood_Angels`, WHC_LEGIONS],
    accent: { hex: '#9a1115', at: 6 },
    trim: { hex: '#d4a63e', at: 4 },
    glow: { hex: '#ffcf8a', at: 3 },
    surface: { hue: 20, chroma: 0.03, lightHue: 60, lightChroma: 0.03 },
  },
  {
    id: 'blood-ravens',
    label: 'Blood Ravens',
    group: 'chapters',
    scheme: 'Deep red armour, bone shoulder pads, black trim and green lenses.',
    sources: ['https://goonhammer.com/how-to-paint-everything-blood-ravens-space-marines'],
    accent: { hex: '#7c1418', at: 7 },
    trim: { hex: '#d8ccaa', at: 3 },
    glow: { hex: '#8fe07a', at: 3 },
    surface: { hue: 15, chroma: 0.022, lightHue: 80, lightChroma: 0.03 },
  },
  {
    id: 'dark-angels',
    label: 'Dark Angels',
    group: 'chapters',
    scheme: 'Caliban Green armour, Deathwing bone, red purity-seal wax and lenses.',
    sources: [`${LEX}Dark_Angels`, WHC_LEGIONS],
    accent: { hex: '#0f4d26', at: 7 },
    trim: { hex: '#d9cfae', at: 3 },
    glow: { hex: '#ff8f7a', at: 3 },
    surface: { hue: 155, chroma: 0.03, lightHue: 95, lightChroma: 0.03 },
  },
  {
    id: 'imperial-fists',
    label: 'Imperial Fists',
    group: 'chapters',
    scheme: 'Averland Sunset yellow armour, black and red heraldry, bone fist.',
    sources: [
      `${LEX}Imperial_Fists`,
      'https://www.goonhammer.com/fists-of-fury-part-1-imperial-fists',
    ],
    accent: { hex: '#f6b818', at: 3 },
    trim: { hex: '#d23a2a', at: 4 },
    glow: { hex: '#ffe680', at: 3 },
    surface: { hue: 80, chroma: 0.025, lightHue: 90, lightChroma: 0.045 },
    bright: true,
  },
  {
    id: 'salamanders',
    label: 'Salamanders',
    group: 'chapters',
    scheme: 'Warpstone green armour, black trim, burnished bronze and promethium flame.',
    sources: [`${LEX}Salamanders`],
    accent: { hex: '#1d7a2c', at: 6 },
    trim: { hex: '#d08a2e', at: 4 },
    glow: { hex: '#ffa149', at: 3 },
    surface: { hue: 145, chroma: 0.022, lightHue: 75, lightChroma: 0.03 },
  },
  {
    id: 'space-wolves',
    label: 'Space Wolves',
    group: 'chapters',
    scheme: 'Fenrisian blue-grey armour, yellow and red markings, wolf pelts and teeth.',
    sources: [`${LEX}Space_Wolves`],
    accent: { hex: '#6d8aa8', at: 4 },
    trim: { hex: '#e0b43a', at: 4 },
    glow: { hex: '#c7ecff', at: 3 },
    surface: { hue: 240, chroma: 0.03, lightHue: 230, lightChroma: 0.018 },
  },
  {
    id: 'grey-knights',
    label: 'Grey Knights',
    group: 'chapters',
    scheme: 'Polished Necron Compound silver, red tabards and seals, psychic blue glow.',
    sources: [`${LEX}Grey_Knights`],
    accent: { hex: '#a8b2bd', at: 3 },
    trim: { hex: '#d0453a', at: 4 },
    glow: { hex: '#a6d4ff', at: 3 },
    surface: { hue: 250, chroma: 0.012, lightHue: 250, lightChroma: 0.012 },
    bright: true,
  },
  {
    id: 'black-templars',
    label: 'Black Templars',
    group: 'chapters',
    scheme: 'Abaddon Black armour, white tabards and parchment, red Templar crosses.',
    sources: [`${LEX}Black_Templars`],
    accent: { hex: '#e9e2cc', at: 1 },
    trim: { hex: '#c8281f', at: 5 },
    glow: { hex: '#f5efe0', at: 2 },
    surface: { hue: 60, chroma: 0.004, lightHue: 85, lightChroma: 0.035 },
    bright: true,
  },

  // Ork clans
  {
    id: 'goffs',
    label: 'Goffs',
    group: 'clans',
    scheme: 'Mostly black, black-and-white checks and dags, red cloth; no flashy colours.',
    sources: [`${LEX}Goffs`],
    accent: { hex: '#e4e6e3', at: 1 },
    trim: { hex: '#b32a22', at: 5 },
    glow: { hex: '#8fd14f', at: 3 },
    surface: { hue: 130, chroma: 0.008, lightHue: 120, lightChroma: 0.008 },
    bright: true,
  },
  {
    id: 'evil-sunz',
    label: 'Evil Sunz',
    group: 'clans',
    scheme: 'Evil Sunz Scarlet "red wunz go fasta", yellow flames and black-and-white checks.',
    sources: [
      `${LEX}Evil_Sunz`,
      'https://www.warhammer-community.com/2018/10/25/25th-oct-clan-fokus-evil-sunzgw-homepage-post-2/',
    ],
    accent: { hex: '#c41a16', at: 5 },
    trim: { hex: '#f0a51f', at: 3 },
    glow: { hex: '#ffb347', at: 3 },
    surface: { hue: 30, chroma: 0.03, lightHue: 60, lightChroma: 0.04 },
  },
  {
    id: 'bad-moons',
    label: 'Bad Moons',
    group: 'clans',
    scheme: 'Rich yellow with black flame patterns, gold teef and gaudy bling.',
    sources: [`${LEX}Bad_Moons`],
    accent: { hex: '#f2c40f', at: 2 },
    trim: { hex: '#c9a05a', at: 4 },
    glow: { hex: '#fff08a', at: 3 },
    surface: { hue: 95, chroma: 0.02, lightHue: 95, lightChroma: 0.05 },
    bright: true,
  },
  {
    id: 'deathskulls',
    label: 'Deathskulls',
    group: 'clans',
    scheme: 'Lucky blue warpaint and plates over looted, rusted scrap.',
    sources: [`${LEX}Deathskulls`],
    accent: { hex: '#2f7fd0', at: 5 },
    trim: { hex: '#c0682e', at: 4 },
    glow: { hex: '#8fd8ff', at: 3 },
    surface: { hue: 45, chroma: 0.02, lightHue: 60, lightChroma: 0.035 },
  },
  {
    id: 'blood-axes',
    label: 'Blood Axes',
    group: 'clans',
    scheme: 'Un-orky camouflage: drab khaki, olive and brown, with blood-red axes.',
    sources: [`${LEX}Space_Ork`, 'https://frontlinegaming.org/2018/10/28/clan-fokus-blood-axes/'],
    accent: { hex: '#7d7a43', at: 5 },
    trim: { hex: '#c0392b', at: 4 },
    glow: { hex: '#a8d86a', at: 3 },
    surface: { hue: 105, chroma: 0.025, lightHue: 100, lightChroma: 0.04 },
  },
  {
    id: 'snakebites',
    label: 'Snakebites',
    group: 'clans',
    scheme: 'Traditional warpaint, Snakebite leather, bone, wood and serpent totems.',
    sources: [
      `${LEX}Snakebites_Clan`,
      'https://frontlinegaming.org/2018/10/23/clan-fokus-snakebites/',
    ],
    accent: { hex: '#a35a22', at: 5 },
    trim: { hex: '#d6c49a', at: 3 },
    glow: { hex: '#b8e05a', at: 3 },
    surface: { hue: 50, chroma: 0.028, lightHue: 65, lightChroma: 0.045 },
  },

  // Factions
  {
    id: 'astra-militarum',
    label: 'Astra Militarum: Cadian',
    group: 'factions',
    scheme: 'Cadian Castellan Green armour plates over khaki fatigues, amber lumens.',
    sources: [
      `${LEX}Cadian_Shock_Troopers`,
      'https://www.warhammer.com/en-EU/shop/astra-militarum-cadian-shock-troops-2023',
    ],
    accent: { hex: '#4e6131', at: 6 },
    trim: { hex: '#c2a878', at: 4 },
    glow: { hex: '#ffcf6a', at: 3 },
    surface: { hue: 115, chroma: 0.025, lightHue: 95, lightChroma: 0.04 },
  },
  {
    id: 'chaos',
    label: 'Chaos: Black Legion',
    group: 'factions',
    scheme: 'Black power armour edged in brass and gold, the red Eye of Horus, warp glow.',
    sources: [`${LEX}Black_Legion`],
    accent: { hex: '#c9a040', at: 3 },
    trim: { hex: '#c8261e', at: 5 },
    glow: { hex: '#ff7ad9', at: 3 },
    surface: { hue: 30, chroma: 0.014, lightHue: 70, lightChroma: 0.035 },
    bright: true,
  },
  {
    id: 'dark-eldar',
    label: 'Dark Eldar: Black Heart',
    group: 'factions',
    scheme: 'Green-black Incubi Darkness armour, bladed silver, blood-purple trophies.',
    sources: [`${LEX}Kabal_of_the_Black_Heart`],
    accent: { hex: '#a0306e', at: 5 },
    trim: { hex: '#7fc4b0', at: 4 },
    glow: { hex: '#7af0c8', at: 3 },
    surface: { hue: 185, chroma: 0.025, lightHue: 170, lightChroma: 0.02 },
  },
  {
    id: 'eldar',
    label: 'Eldar: Biel-Tan',
    group: 'factions',
    scheme: 'Biel-Tan emerald armour, bone-white helms and plates, red spirit stones.',
    sources: [`${LEX}Biel-tan`],
    accent: { hex: '#14935a', at: 5 },
    trim: { hex: '#e6e4da', at: 2 },
    glow: { hex: '#ff8a9a', at: 3 },
    surface: { hue: 165, chroma: 0.02, lightHue: 150, lightChroma: 0.02 },
  },
  {
    id: 'tau',
    label: "T'au: T'au Sept",
    group: 'factions',
    scheme: "T'au Light Ochre armour, off-white panels, dark grey undersuit, blue lenses.",
    sources: [`${LEX}T%27au_Sept`, 'https://goonhammer.com/how-to-paint-everything-tau'],
    accent: { hex: '#c58430', at: 4 },
    trim: { hex: '#dcd4c2', at: 3 },
    glow: { hex: '#8ad6ff', at: 3 },
    surface: { hue: 70, chroma: 0.022, lightHue: 75, lightChroma: 0.04 },
    bright: true,
  },
  {
    id: 'tyranids',
    label: 'Tyranids: Leviathan',
    group: 'factions',
    scheme: 'Wraithbone carapace shaded Magos Purple, Naggaroth Night flesh and claws.',
    sources: [WHC_NIDS],
    accent: { hex: '#7a46b0', at: 5 },
    trim: { hex: '#e4d6bb', at: 3 },
    glow: { hex: '#e0a8ff', at: 3 },
    surface: { hue: 305, chroma: 0.03, lightHue: 330, lightChroma: 0.02 },
  },
  {
    id: 'necrons',
    label: 'Necrons: Sautekh',
    group: 'factions',
    scheme: 'Leadbelcher gunmetal living metal, Tesseract green glow, dark bronze.',
    sources: [`${LEX}Sautekh_Dynasty`],
    accent: { hex: '#2fd46a', at: 3 },
    trim: { hex: '#b9975a', at: 4 },
    glow: { hex: '#7dff9e', at: 3 },
    surface: { hue: 160, chroma: 0.012, lightHue: 160, lightChroma: 0.012 },
    bright: true,
  },
]

export const THEME_IDS = THEMES.map((t) => t.id)

export function isThemeId(value: unknown): value is string {
  return typeof value === 'string' && THEME_IDS.includes(value)
}

export function themeById(id: string): ThemeSpec {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]!
}
