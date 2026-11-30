<script setup lang="ts">
/**
 * Dark Eldar skin wordmark: CONQUEST cut into a long hooked blade, with a skyline of barbed
 * Commorragh-style spires rising behind it and a smaller blade carrying the subtitle.
 * Hand-drawn for this site. Silver letters edged in black; the blade's edge and the spires
 * take the theme's accent and trim scales. Rendered inside AppWordmark, which carries the
 * accessible name.
 */
const props = withDefaults(
  defineProps<{ size?: 'sm' | 'md' | 'lg' | 'xl'; subtitle?: boolean }>(),
  { size: 'md', subtitle: true },
)

/** Spires: centre x, tip y (above the viewBox; the svg overflows); barbs alternate sides. */
const SPIRES: [number, number][] = [
  [62, 8],
  [116, -4],
  [196, 12],
  [262, -8],
  [328, 6],
  [404, -2],
  [458, 10],
]
const spires = SPIRES.map(([x, tip], i) => {
  const s = i % 2 ? -1 : 1
  const pts: [number, number][] = [
    [x - 11 * s, 48],
    [x - 2.4 * s, tip + 18],
    [x - 12 * s, tip + 9],
    [x - 1.4 * s, tip + 11],
    [x, tip],
    [x + 2.6 * s, tip + 20],
    [x + 11 * s, 48],
  ]
  return `M${pts.map((p) => p.join(' ')).join('L')}Z`
})

const BLADE = 'M2 74L34 42L486 34L518 46L498 58L504 70L482 104L36 108Z'
const BARBS = [80, 150, 360, 430].map((x) => `M${x} 106L${x + 16} 105.4L${x + 4} 119Z`).join('')
const LETTERS = 'CONQUEST'.split('').map((ch, i) => ({ ch, x: 50 + i * 60 }))

const uid = useId()
const id = (name: string) => `de-${name}-${uid}`

const heights = {
  sm: 'h-11',
  md: 'h-20',
  lg: 'h-32 sm:h-40',
  xl: 'h-32 sm:h-52 lg:h-60',
}
</script>

<template>
  <svg
    :viewBox="props.subtitle ? '0 0 520 148' : '0 0 520 122'"
    class="de-wordmark block w-auto overflow-visible"
    :class="heights[props.size]"
    focusable="false"
  >
    <defs>
      <linearGradient :id="id('spire')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-ultramarine-400)" />
        <stop offset=".35" style="stop-color: var(--color-ultramarine-700)" />
        <stop offset=".8" stop-color="#0d0b10" />
      </linearGradient>
      <linearGradient :id="id('blade')" x1="0" y1="0" x2=".15" y2="1">
        <stop offset="0" stop-color="#1c2a27" />
        <stop offset=".5" stop-color="#0c1312" />
        <stop offset="1" stop-color="#050807" />
      </linearGradient>
      <linearGradient :id="id('silver')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-gilt-50)" />
        <stop offset=".48" style="stop-color: var(--color-gilt-200)" />
        <stop offset=".52" style="stop-color: var(--color-gilt-400)" />
        <stop offset="1" style="stop-color: var(--color-gilt-200)" />
      </linearGradient>
    </defs>

    <g class="de-wordmark__spires">
      <path
        v-for="(d, i) in spires"
        :key="i"
        :d="d"
        :fill="`url(#${id('spire')})`"
        stroke-width="1"
        style="stroke: var(--color-gilt-400)"
        stroke-opacity=".6"
      />
    </g>

    <path :d="BARBS" style="fill: var(--color-ultramarine-500)" stroke="#050407" />
    <path
      :d="BLADE"
      :fill="`url(#${id('blade')})`"
      stroke-width="2.5"
      stroke-linejoin="miter"
      style="stroke: var(--color-ultramarine-500)"
    />
    <!-- honed edges: a bright line along the top, a dark one along the bottom -->
    <path
      d="M38 47L484 39L506 47"
      fill="none"
      stroke-width="1.2"
      style="stroke: var(--color-gilt-300)"
      stroke-opacity=".7"
    />
    <path d="M40 102L478 98" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="2" />

    <g class="de-wordmark__letters" font-size="70" text-anchor="middle">
      <text
        v-for="(l, i) in LETTERS"
        :key="i"
        :x="l.x"
        y="92"
        class="de-wordmark__letter"
        :fill="`url(#${id('silver')})`"
      >
        {{ l.ch }}
      </text>
    </g>

    <g v-if="props.subtitle" class="de-wordmark__sub">
      <path
        d="M136 130L156 116L368 113L388 127L370 145L154 146Z"
        fill="#0a0e0d"
        stroke-width="1.6"
        style="stroke: var(--color-ultramarine-500)"
      />
      <text x="262" y="136.5" text-anchor="middle" font-size="16" letter-spacing="6">
        DECKBUILDER
      </text>
    </g>
  </svg>
</template>
