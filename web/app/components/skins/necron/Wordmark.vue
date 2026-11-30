<script setup lang="ts">
/**
 * Necron skin wordmark: CONQUEST cut into a dark living-metal cartouche with chamfered ends,
 * the letters polished necrodermis over a gauss-green glow, a power orb set into the top edge
 * and columns of tomb glyphs at each end. Hand-drawn for this site (no Games Workshop marks).
 * Rendered inside AppWordmark, which carries the accessible name.
 */
const props = withDefaults(
  defineProps<{ size?: 'sm' | 'md' | 'lg' | 'xl'; subtitle?: boolean }>(),
  { size: 'md', subtitle: true },
)

const uid = useId()
const id = (name: string) => `necron-${name}-${uid}`

const CARTOUCHE = 'M14 34L42 14H478L506 34V94L478 114H42L14 94Z'
const INNER = 'M24 37L46 21H474L496 37V91L474 107H46L24 91Z'

/** A column of small tomb glyphs: bars, dots, lozenges and a hooked key, top to bottom. */
function column(x: number): string {
  return [
    `M${x - 5} 30h10v2.4h-10Z`,
    `M${x} 37l3.6 3.6-3.6 3.6-3.6-3.6Z`,
    `M${x - 4.6} 50h2.6v2.6h-2.6ZM${x + 2} 50h2.6v2.6h-2.6Z`,
    `M${x - 1.2} 57h2.4v9h-2.4ZM${x - 5} 59.4h10v2h-10Z`,
    `M${x - 4} 71h8v2.2h-8Z`,
    `M${x} 77l4 5h-8Z`,
    `M${x - 5} 87h10v2.4h-10Z`,
  ].join('')
}

/** Dot-and-dash glyph strings either side of the subtitle. */
const DASHES = (x0: number, dir: 1 | -1) =>
  [0, 1, 2, 3, 4, 5]
    .map((k) => {
      const x = x0 + dir * k * 13
      return k % 2 ? `M${x - 1.6} 129.4h3.2v3.2h-3.2Z` : `M${x - 4} 130.2h8v1.6h-8Z`
    })
    .join('')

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
    class="necron-wordmark block w-auto overflow-visible"
    :class="heights[props.size]"
    focusable="false"
  >
    <defs>
      <linearGradient :id="id('slab')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2c3431" />
        <stop offset=".5" stop-color="#151a18" />
        <stop offset="1" stop-color="#0a0d0c" />
      </linearGradient>
      <linearGradient :id="id('metal')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f4f8f4" />
        <stop offset=".45" stop-color="#aeb8b1" />
        <stop offset=".55" stop-color="#7d8881" />
        <stop offset="1" stop-color="#d9e0db" />
      </linearGradient>
      <linearGradient :id="id('bronze')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#d9b874" />
        <stop offset="1" stop-color="#6e5126" />
      </linearGradient>
      <radialGradient :id="id('orb')" cx="50%" cy="45%" r="55%">
        <stop offset="0" stop-color="#f2fff4" />
        <stop offset=".35" class="necron-wordmark__glow-stop" />
        <stop offset="1" stop-color="#06301a" />
      </radialGradient>
      <filter :id="id('blur')" x="-10%" y="-30%" width="120%" height="160%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
    </defs>

    <!-- cartouche: dark living metal, bronze edge, a gauss-green inner line -->
    <path :d="CARTOUCHE" :fill="`url(#${id('slab')})`" stroke="#050706" stroke-width="5" />
    <path :d="CARTOUCHE" fill="none" :stroke="`url(#${id('bronze')})`" stroke-width="2.4" />
    <path :d="INNER" fill="none" class="necron-wordmark__line" stroke-width="1.2" />
    <!-- fine machining lines -->
    <path
      d="M60 30H460M60 98H460"
      stroke="#fff"
      stroke-opacity=".06"
      stroke-width="1"
      stroke-dasharray="22 6 4 6"
    />

    <!-- tomb glyph columns -->
    <path :d="column(35)" class="necron-wordmark__glyphs" />
    <path :d="column(485)" class="necron-wordmark__glyphs" />

    <!-- letters: a green glow behind polished necrodermis -->
    <g class="necron-wordmark__letters" font-size="66" text-anchor="middle" letter-spacing="9">
      <text
        x="260"
        y="88"
        textLength="392"
        class="necron-wordmark__halo"
        :filter="`url(#${id('blur')})`"
      >
        CONQUEST
      </text>
      <text
        x="260"
        y="88"
        textLength="392"
        :fill="`url(#${id('metal')})`"
        stroke="#060807"
        stroke-width="2.4"
      >
        CONQUEST
      </text>
    </g>

    <!-- power orb in the top edge, cradled by a bronze crescent -->
    <path d="M244 14A16 16 0 0 0 276 14" fill="none" stroke="#050706" stroke-width="7" />
    <path
      d="M244 14A16 16 0 0 0 276 14"
      fill="none"
      :stroke="`url(#${id('bronze')})`"
      stroke-width="3.4"
    />
    <circle cx="260" cy="11" r="8.5" fill="#050706" />
    <circle cx="260" cy="11" r="6.5" :fill="`url(#${id('orb')})`" />

    <g v-if="props.subtitle" class="necron-wordmark__sub">
      <path :d="DASHES(150, -1)" />
      <path :d="DASHES(370, 1)" />
      <text x="260" y="137" text-anchor="middle" font-size="17" letter-spacing="8">
        DECKBUILDER
      </text>
    </g>
  </svg>
</template>
