/**
 * Turns a ThemeSpec into CSS custom properties: three 11-step OKLCH scales (accent, trim,
 * glow) that replace the ultramarine, gilt and plasma scales, plus tinted gunmetal (dark) and
 * parchment (light) surfaces, text and trim tokens. Every shade the site uses as text or as a
 * button fill is nudged until it meets WCAG AA, and test/unit/themes.test.ts checks the result.
 * Run `bun scripts/build-themes.ts` after changing a theme to regenerate assets/css/themes.css.
 */
import type { ScaleSpec, ThemeSpec } from './themes'

type Rgb = [number, number, number]
type Lch = [number, number, number]

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
/** OKLCH lightness of each step in the default ultramarine scale; new scales follow its curve. */
const RAMP = [0.97, 0.93, 0.86, 0.76, 0.67, 0.55, 0.49, 0.43, 0.37, 0.32, 0.24]
const L_TOP = 0.975
const L_BOTTOM = 0.2

export const AA = 4.5
export const AA_LARGE = 3
/** Aim a little above the threshold so rounding to hex never drops us under it. */
const TARGET = 4.6

export const INK_LIGHT = '#ffffff'
export const INK_DARK = '#0b0b0c'

// ---------------------------------------------------------------------------- colour maths

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace('#', '')
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as Rgb
}

export function rgbToHex([r, g, b]: Rgb): string {
  const to = (v: number) =>
    Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(toLinear) as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two opaque colours. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

function rgbToOklch(rgb: Rgb): Lch {
  const [r, g, b] = rgb.map(toLinear) as Rgb
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const H = (Math.atan2(B, A) * 180) / Math.PI
  return [L, Math.hypot(A, B), H < 0 ? H + 360 : H]
}

function oklchToLinear([L, C, H]: Lch): Rgb {
  const a = C * Math.cos((H * Math.PI) / 180)
  const b = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const inGamut = (rgb: Rgb) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4)

/** OKLCH to hex, reducing chroma (keeping lightness and hue) until it fits sRGB. */
export function oklchToHex([L, C, H]: Lch): string {
  let lo = 0
  let hi = C
  if (!inGamut(oklchToLinear([L, C, H]))) {
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (inGamut(oklchToLinear([L, mid, H]))) lo = mid
      else hi = mid
    }
    C = lo
  }
  return rgbToHex(oklchToLinear([L, C, H]).map(toGamma) as Rgb)
}

export const hexToOklch = (hex: string): Lch => rgbToOklch(hexToRgb(hex))

// ---------------------------------------------------------------------------- scales

/** Eleven shades through the base colour, following the default scale's lightness curve. */
export function makeScale({ hex, at }: ScaleSpec): string[] {
  return makeScaleLch({ hex, at }).map(oklchToHex)
}

function makeScaleLch({ hex, at }: ScaleSpec): Lch[] {
  const [Lb, Cb, H] = hexToOklch(hex)
  const Ra = RAMP[at]!
  return RAMP.map((R, i): Lch => {
    if (i === at) return [Lb, Cb, H]
    let L: number
    if (i < at) L = Lb + ((R - Ra) / (RAMP[0]! - Ra || 1)) * (L_TOP - Lb)
    else L = Lb - ((Ra - R) / (Ra - RAMP[10]! || 1)) * (Lb - L_BOTTOM)
    // Chroma tapers towards white and, less, towards black.
    const t = i < at ? (L - Lb) / (L_TOP - Lb || 1) : (Lb - L) / (Lb - L_BOTTOM || 1)
    const C = Cb * (i < at ? 1 - 0.85 * t : 1 - 0.4 * t)
    return [L, C, H]
  })
}

/**
 * Move one shade's lightness (darker or lighter) until `ok(hex)` holds, then push the
 * neighbouring shades along so the scale stays ordered from light to dark.
 */
function adjust(scale: Lch[], index: number, dir: -1 | 1, ok: (hex: string) => boolean) {
  const shade = scale[index]!
  for (let i = 0; i < 100 && !ok(oklchToHex(shade)); i++) {
    shade[0] = Math.min(0.995, Math.max(0.05, shade[0] + dir * 0.005))
  }
  const gap = 0.025
  for (let i = index + 1; i < scale.length; i++) {
    scale[i]![0] = Math.min(scale[i]![0], scale[i - 1]![0] - gap)
  }
  for (let i = index - 1; i >= 0; i--) {
    scale[i]![0] = Math.max(scale[i]![0], Math.min(0.995, scale[i + 1]![0] + gap))
  }
}

// ---------------------------------------------------------------------------- surfaces

/** Default (untinted) surface and text colours, copied from assets/css/theme.css. */
export const DEFAULT_SURFACES = {
  dark: {
    '--ui-bg': '#0b0b0c',
    '--ui-bg-muted': '#16181a',
    '--ui-bg-elevated': '#232629',
    '--ui-bg-accented': '#3d3f40',
    '--ui-border': '#3d3f40',
    '--ui-border-muted': '#292d30',
    '--ui-border-accented': '#5a5f62',
    '--plate-bg': '#292d30',
    '--plate-bg-2': '#1f2225',
    '--rivet-light': '#8d9296',
    '--ui-text-dimmed': '#8f8c7e',
    '--ui-text-muted': '#aaa795',
    '--ui-text-toned': '#c3bea9',
    '--ui-text': '#d6d3c3',
    '--ui-text-highlighted': '#f0f0ea',
  },
  light: {
    '--ui-bg': '#e8e2cf',
    '--ui-bg-muted': '#ded7c0',
    '--ui-bg-elevated': '#f2edde',
    '--ui-bg-accented': '#cfc6aa',
    '--ui-border': '#b9ad8c',
    '--ui-border-muted': '#cfc6aa',
    '--plate-bg': '#f2edde',
    '--plate-bg-2': '#e3dcc6',
    '--rivet-light': '#f7f1e1',
    '--ui-text-dimmed': '#5f5848',
    '--ui-text-muted': '#4f4a3e',
    '--ui-text-toned': '#3a352c',
    '--ui-text': '#2a2620',
    '--ui-text-highlighted': '#14120e',
  },
} as const

function tint(hex: string, hue: number, chroma: number): string {
  const [L] = hexToOklch(hex)
  // Keep near-black and near-white surfaces subtle.
  const k = Math.min(1, Math.max(0.45, Math.min(L, 1 - L) / 0.3))
  return oklchToHex([L, chroma * k, hue])
}

function tintSurfaces<K extends string>(
  base: Record<K, string>,
  hue: number,
  chroma: number,
): Record<K, string> {
  const out = {} as Record<K, string>
  for (const [key, hex] of Object.entries(base) as [K, string][]) {
    // Text keeps less of the tint than the surfaces so it still reads as bone or ink.
    const c = key.startsWith('--ui-text') ? Math.min(chroma * 0.5, 0.015) : chroma
    out[key] = tint(hex, hue, c)
  }
  return out
}

// ---------------------------------------------------------------------------- tokens

export interface ThemeTokens {
  scales: { ultramarine: string[]; gilt: string[]; plasma: string[] }
  /** Same in both colour modes. */
  shared: Record<string, string>
  dark: Record<string, string>
  light: Record<string, string>
}

/** Pick the first shade, walking from `start` in `dir`, that passes AA against every surface. */
function readable(scale: string[], start: number, dir: -1 | 1, surfaces: string[]): string {
  for (let i = start; i >= 0 && i < scale.length; i += dir) {
    if (surfaces.every((s) => contrast(scale[i]!, s) >= TARGET)) return scale[i]!
  }
  return scale[dir === 1 ? scale.length - 1 : 0]!
}

const alpha = (hex: string, a: number) => {
  const [r, g, b] = hexToRgb(hex).map((v) => Math.round(v * 255))
  return `rgb(${r} ${g} ${b} / ${a})`
}

export function themeTokens(spec: ThemeSpec): ThemeTokens {
  const { hue, chroma, lightHue = hue, lightChroma = 0.025 } = spec.surface
  const dark = tintSurfaces({ ...DEFAULT_SURFACES.dark }, hue, chroma)
  const light = tintSurfaces({ ...DEFAULT_SURFACES.light }, lightHue, lightChroma)
  const darkReadOn = [dark['--ui-bg'], dark['--ui-bg-elevated'], dark['--plate-bg']]
  const lightReadOn = [light['--ui-bg'], light['--ui-bg-muted'], light['--plate-bg']]

  const accent = makeScaleLch(spec.accent)
  const trim = makeScaleLch(spec.trim)
  const glow = makeScaleLch(spec.glow)

  // Pages hard-code `bg-ultramarine-600 text-white`: keep 600 dark enough for white text.
  adjust(accent, 6, -1, (h) => contrast(h, INK_LIGHT) >= TARGET)
  // `text-gilt-400` icons and figures on dark plates, and dark ink on gilt-400 badges.
  adjust(trim, 4, 1, (h) => darkReadOn.every((s) => contrast(h, s) >= TARGET))
  adjust(trim, 4, -1, (h) => contrast(h, INK_DARK) >= TARGET)
  // `text-plasma-300` icons and focus outlines on dark plates.
  adjust(glow, 3, 1, (h) => darkReadOn.every((s) => contrast(h, s) >= TARGET))
  if (spec.bright) {
    // Bright accents fill buttons with 400 (hover 300, active 500) under dark ink.
    adjust(accent, 5, 1, (h) => contrast(h, INK_DARK) >= TARGET)
  }

  const a = accent.map(oklchToHex)
  const g = trim.map(oklchToHex)
  const p = glow.map(oklchToHex)

  const fill = spec.bright
    ? { fill: a[4]!, hover: a[3]!, active: a[5]!, ink: INK_DARK }
    : { fill: a[6]!, hover: a[5]!, active: a[7]!, ink: INK_LIGHT }
  // A non-bright accent's hover shade (500) may be too light for white text: hover darker.
  if (!spec.bright && contrast(fill.hover, INK_LIGHT) < TARGET) fill.hover = a[7]!

  return {
    scales: { ultramarine: a, gilt: g, plasma: p },
    shared: {
      '--accent-fill': fill.fill,
      '--accent-fill-hover': fill.hover,
      '--accent-fill-active': fill.active,
      '--accent-ink': fill.ink,
    },
    dark: {
      ...dark,
      '--ui-primary': readable(a, 4, -1, darkReadOn),
      '--ui-secondary': readable(g, 4, -1, darkReadOn),
      '--ui-text-inverted': INK_DARK,
      '--ui-bg-inverted': dark['--ui-text-highlighted'],
      '--ui-border-inverted': dark['--ui-text-highlighted'],
      '--plate-edge': g[7]!,
      '--rule': g[5]!,
      '--rule-soft': alpha(g[5]!, 0.4),
      '--rivet-dark': dark['--ui-bg'],
      '--glow': alpha(p[3]!, 0.45),
      '--haze': alpha(a[5]!, 0.16),
    },
    light: {
      ...light,
      '--ui-primary': readable(a, 7, 1, lightReadOn),
      '--ui-secondary': readable(g, 7, 1, lightReadOn),
      '--ui-text-inverted': DEFAULT_SURFACES.dark['--ui-text-highlighted'],
      '--ui-bg-inverted': DEFAULT_SURFACES.dark['--ui-bg-elevated'],
      '--ui-border-inverted': DEFAULT_SURFACES.dark['--ui-bg-elevated'],
      '--ui-border-accented': g[5]!,
      '--plate-edge': g[5]!,
      '--rule': g[6]!,
      '--rule-soft': alpha(g[6]!, 0.45),
      '--rivet-dark': g[7]!,
      '--glow': alpha(a[7]!, 0.35),
      '--haze': alpha(g[5]!, 0.18),
    },
  }
}

/** Tokens of the built-in default theme, as declared in assets/css/theme.css. */
export const DEFAULT_TOKENS: ThemeTokens = {
  scales: {
    ultramarine: [
      '#eef4fc',
      '#d8e5f7',
      '#b3cbee',
      '#82a9e1',
      '#5a8fd6',
      '#2f6db5',
      '#275da0',
      '#1f4e8c',
      '#1b3f6f',
      '#17335a',
      '#0e1f38',
    ],
    gilt: [
      '#faf6ef',
      '#f1e8d6',
      '#e2d0ad',
      '#cfb383',
      '#bb9a68',
      '#a57f53',
      '#8a6844',
      '#725941',
      '#5a4533',
      '#3f3125',
      '#241b14',
    ],
    plasma: [
      '#effcff',
      '#d9f7ff',
      '#bff1ff',
      '#9fe8ff',
      '#5fd6f7',
      '#27bde6',
      '#1597c2',
      '#12708f',
      '#18627f',
      '#19526b',
      '#0b3447',
    ],
  },
  shared: {
    '--accent-fill': '#275da0',
    '--accent-fill-hover': '#2f6db5',
    '--accent-fill-active': '#1f4e8c',
    '--accent-ink': INK_LIGHT,
  },
  dark: {
    ...DEFAULT_SURFACES.dark,
    '--ui-primary': '#82a9e1',
    '--ui-secondary': '#bb9a68',
    '--ui-text-inverted': '#0b0b0c',
    '--ui-bg-inverted': '#f0f0ea',
    '--ui-border-inverted': '#f0f0ea',
    '--plate-edge': '#725941',
    '--rule': '#a57f53',
    '--rule-soft': 'rgb(165 127 83 / 0.4)',
    '--rivet-dark': '#0b0b0c',
    '--glow': 'rgb(159 232 255 / 0.45)',
    '--haze': 'rgb(76 86 92 / 0.18)',
  },
  light: {
    ...DEFAULT_SURFACES.light,
    '--ui-primary': '#1f4e8c',
    '--ui-secondary': '#725941',
    '--ui-text-inverted': '#f0f0ea',
    '--ui-bg-inverted': '#1b1d1f',
    '--ui-border-inverted': '#1b1d1f',
    '--ui-border-accented': '#a57f53',
    '--plate-edge': '#a57f53',
    '--rule': '#8a6844',
    '--rule-soft': 'rgb(138 104 68 / 0.45)',
    '--rivet-dark': '#6e5a40',
    '--glow': 'rgb(31 78 140 / 0.35)',
    '--haze': 'rgb(165 127 83 / 0.18)',
  },
}

export function tokensFor(spec: ThemeSpec): ThemeTokens {
  return spec.id === 'default' ? DEFAULT_TOKENS : themeTokens(spec)
}

// ---------------------------------------------------------------------------- CSS

const decls = (vars: Record<string, string>, indent = '  ') =>
  Object.entries(vars)
    .map(([k, v]) => `${indent}${k}: ${v};`)
    .join('\n')

/**
 * CSS for every theme. Selectors work on <html> and on any element, so the style guide can
 * preview a theme inside a single panel. The default theme repeats theme.css so that it can
 * also be previewed inside another theme.
 */
export function themeCss(themes: ThemeSpec[]): string {
  const repoint: Record<string, string> = {}
  for (const [semantic, scale] of [
    ['primary', 'ultramarine'],
    ['secondary', 'gilt'],
    ['info', 'plasma'],
  ] as const) {
    SHADES.forEach((s) => (repoint[`--ui-color-${semantic}-${s}`] = `var(--color-${scale}-${s})`))
  }
  const out = [
    '/*',
    ' * Generated by scripts/build-themes.ts from app/utils/themes.ts. Do not edit by hand.',
    ' * Each theme swaps the ultramarine (accent), gilt (trim) and plasma (glow) scales and',
    ' * tints the surfaces. The default values also live in theme.css.',
    ' */',
    '',
    '/* Nested previews: re-resolve the Nuxt UI colour aliases against the local scales. */',
    `[data-theme]:not(html) {\n${decls(repoint)}\n}`,
  ]
  for (const spec of themes) {
    const t = tokensFor(spec)
    const scales: Record<string, string> = {}
    for (const [name, list] of Object.entries(t.scales)) {
      list.forEach((hex, i) => (scales[`--color-${name}-${SHADES[i]}`] = hex))
    }
    const sel = `[data-theme='${spec.id}']`
    out.push(
      '',
      `/* ${spec.label}: ${spec.scheme} */`,
      `${sel} {\n${decls({ ...scales, ...t.shared })}\n}`,
      `.dark${sel},\n.dark ${sel} {\n${decls(t.dark)}\n}`,
      `html:not(.dark)${sel},\nhtml:not(.dark) ${sel} {\n${decls(t.light)}\n}`,
    )
  }
  return `${out.join('\n')}\n`
}
