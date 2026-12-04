<script setup lang="ts">
/**
 * Ork skin wordmark: CONQUEST bashed together from mismatched scrap plates, bolted and
 * crudely welded, with a hazard-striped offcut and a checked strip. Hand-drawn for this site.
 * The letters are painted on in the clan's colours (accent and trim scales of the theme).
 * Rendered inside AppWordmark, which carries the accessible name.
 */
const props = withDefaults(
  defineProps<{ size?: 'sm' | 'md' | 'lg' | 'xl'; subtitle?: boolean }>(),
  { size: 'md', subtitle: true },
)

type Pt = [number, number]

/** Scrap plates: corners (clockwise) and paint. */
const PLATES: { pts: Pt[]; fill: string; edge: string }[] = [
  {
    pts: [
      [8, 26],
      [196, 12],
      [204, 104],
      [14, 114],
    ],
    fill: 'rust',
    edge: '#3a1d0c',
  },
  {
    pts: [
      [184, 20],
      [352, 30],
      [346, 112],
      [178, 102],
    ],
    fill: 'paint',
    edge: '#141210',
  },
  {
    pts: [
      [336, 10],
      [512, 20],
      [506, 110],
      [340, 116],
    ],
    fill: 'scrap',
    edge: '#1b1b18',
  },
]

const r = (n: number) => Math.round(n * 10) / 10

/** Rivets along each plate edge, pulled 7 units in towards the plate's middle. */
function rivets(pts: Pt[]): Pt[] {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length
  const out: Pt[] = []
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]!
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(len / 34))
    for (let k = 0; k < n; k++) {
      const t = k / n
      const x = a[0] + (b[0] - a[0]) * t
      const y = a[1] + (b[1] - a[1]) * t
      const d = Math.hypot(cx - x, cy - y)
      out.push([r(x + ((cx - x) / d) * 7), r(y + ((cy - y) / d) * 7)])
    }
  })
  return out
}

const plates = PLATES.map((p) => ({
  ...p,
  d: `M${p.pts.map((q) => q.join(' ')).join('L')}Z`,
  rivets: rivets(p.pts),
}))

/** Letters: each cut and painted separately, knocked slightly askew. */
const LETTERS = 'CONQUEST'.split('').map((ch, i) => ({
  ch,
  x: 40 + i * 62,
  y: 92 + [0, -5, 4, -2, 5, -4, 2, -1][i]!,
  rot: [-7, 5, -3, 6, -5, 3, -6, 7][i]!,
  paint: i === 1 || i === 6 ? 'trim' : 'bone',
}))

const uid = useId()
const id = (name: string) => `ork-${name}-${uid}`

const heights = {
  sm: 'h-11',
  md: 'h-20',
  lg: 'h-32 sm:h-40',
  xl: 'h-32 sm:h-52 lg:h-60',
}
</script>

<template>
  <svg
    :viewBox="props.subtitle ? '0 0 520 146' : '0 0 520 124'"
    class="ork-wordmark block w-auto overflow-visible"
    :class="heights[props.size]"
    focusable="false"
  >
    <defs>
      <linearGradient :id="id('rust')" x1="0" y1="0" x2=".3" y2="1">
        <stop offset="0" stop-color="#9a5226" />
        <stop offset=".55" stop-color="#6e3415" />
        <stop offset="1" stop-color="#3f1d0b" />
      </linearGradient>
      <linearGradient :id="id('paint')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-ultramarine-600)" />
        <stop offset="1" style="stop-color: var(--color-ultramarine-800)" />
      </linearGradient>
      <linearGradient :id="id('scrap')" x1="0" y1="0" x2=".2" y2="1">
        <stop offset="0" stop-color="#6f716b" />
        <stop offset=".5" stop-color="#4a4c48" />
        <stop offset="1" stop-color="#2a2b28" />
      </linearGradient>
      <radialGradient :id="id('rivet')" cx="35%" cy="30%" r="70%">
        <stop offset="0" stop-color="#e6dfcc" />
        <stop offset=".45" stop-color="#8d8572" />
        <stop offset="1" stop-color="#2a241c" />
      </radialGradient>
      <pattern
        :id="id('hazard')"
        width="14"
        height="14"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="14" height="14" fill="#141210" />
        <rect width="7" height="14" style="fill: var(--color-gilt-400)" />
      </pattern>
      <pattern :id="id('checks')" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="#ecebe4" />
        <rect width="6" height="6" fill="#121210" />
        <rect x="6" y="6" width="6" height="6" fill="#121210" />
      </pattern>
      <filter :id="id('grime')" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" />
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.05" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
    </defs>

    <g class="ork-wordmark__heap">
      <!-- hazard offcut and checked strip poking out from under the plates -->
      <path d="M22 100 L176 108 L174 126 L20 120 Z" :fill="`url(#${id('hazard')})`" />
      <path d="M22 100 L176 108 L174 126 L20 120 Z" fill="none" stroke="#141210" stroke-width="2" />
      <path d="M352 104 L502 98 L504 118 L354 124 Z" :fill="`url(#${id('checks')})`" />
      <path
        d="M352 104 L502 98 L504 118 L354 124 Z"
        fill="none"
        stroke="#141210"
        stroke-width="2"
      />

      <g v-for="(p, i) in plates" :key="i">
        <path :d="p.d" :fill="`url(#${id(p.fill)})`" :stroke="p.edge" stroke-width="3" />
        <!-- grime and scratches -->
        <path :d="p.d" fill="#000" opacity=".35" :filter="`url(#${id('grime')})`" />
        <path :d="p.d" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="1" />
        <g v-for="([x, y], k) in p.rivets" :key="k">
          <circle :cx="x" :cy="y + 0.8" r="3.4" fill="#000" opacity=".5" />
          <circle :cx="x" :cy="y" r="3.2" :fill="`url(#${id('rivet')})`" />
        </g>
      </g>

      <!-- crude weld beads where the plates overlap -->
      <path
        d="M187 26 C193 46 182 64 190 84 S184 98 186 104"
        fill="none"
        stroke="#d9cdb0"
        stroke-opacity=".75"
        stroke-width="4"
        stroke-linecap="round"
        stroke-dasharray="1.5 4"
      />
      <path
        d="M342 18 C350 40 338 62 346 84 S340 104 344 114"
        fill="none"
        stroke="#d9cdb0"
        stroke-opacity=".75"
        stroke-width="4"
        stroke-linecap="round"
        stroke-dasharray="1.5 4"
      />
      <!-- dents, scratches and a couple of bullet holes -->
      <path
        d="M30 44 l38 -6 M120 90 l46 8 M230 46 l30 -12 M402 38 l52 6 M430 96 l40 -10"
        stroke="#fff"
        stroke-opacity=".18"
        stroke-width="1.2"
      />
      <g>
        <circle cx="164" cy="34" r="4.2" fill="#0b0a09" />
        <circle cx="164" cy="34" r="4.2" fill="none" stroke="#c8b9a0" stroke-opacity=".5" />
        <circle cx="474" cy="88" r="3.6" fill="#0b0a09" />
        <circle cx="474" cy="88" r="3.6" fill="none" stroke="#c8b9a0" stroke-opacity=".5" />
      </g>
      <!-- hex bolts -->
      <g fill="#3b3a35" stroke="#0e0d0b" stroke-width="1.5">
        <path d="M262 108 l5 -3 l5 3 v6 l-5 3 l-5 -3 Z" />
        <path d="M30 70 l4 -2.4 l4 2.4 v4.8 l-4 2.4 l-4 -2.4 Z" />
        <path d="M494 56 l4 -2.4 l4 2.4 v4.8 l-4 2.4 l-4 -2.4 Z" />
      </g>
    </g>

    <!-- painted letters: thick black outline, then paint, then a chipped highlight -->
    <g class="ork-wordmark__letters" font-size="84" text-anchor="middle">
      <text
        v-for="(l, i) in LETTERS"
        :key="i"
        :x="l.x"
        :y="l.y"
        :transform="`rotate(${l.rot} ${l.x} ${l.y - 30})`"
        :class="`ork-wordmark__letter ork-wordmark__letter--${l.paint}`"
      >
        {{ l.ch }}
      </text>
    </g>

    <g v-if="props.subtitle" class="ork-wordmark__sub">
      <path d="M150 120 L370 116 L374 144 L146 145 Z" fill="#161411" stroke="#000" />
      <circle cx="158" cy="131" r="2.6" :fill="`url(#${id('rivet')})`" />
      <circle cx="363" cy="129" r="2.6" :fill="`url(#${id('rivet')})`" />
      <text x="260" y="138" text-anchor="middle" font-size="21" letter-spacing="5">DEKKBUILDA</text>
    </g>
  </svg>
</template>
