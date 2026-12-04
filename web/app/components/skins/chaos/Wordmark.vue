<script setup lang="ts">
/**
 * Chaos skin wordmark: CONQUEST in brass on a spiked, blackened-iron banner edged in gilt and
 * blood, with an eight-pointed star bursting out behind it and a plaque below flanked by
 * invented runes. Hand-drawn for this site in the theme's accent (brass), trim (crimson) and
 * glow (warp) scales. Rendered inside AppWordmark, which carries the accessible name.
 */
const props = withDefaults(
  defineProps<{ size?: 'sm' | 'md' | 'lg' | 'xl'; subtitle?: boolean }>(),
  { size: 'md', subtitle: true },
)

const r = (n: number) => Math.round(n * 10) / 10

/** The banner: spiked top and bottom edges, pointed ends. */
const BANNER = (() => {
  const top: string[] = []
  const bottom: string[] = []
  const left = 20
  const right = 500
  const step = 24
  const n = Math.round((right - left) / step)
  for (let i = 0; i < n; i++) {
    const x = left + i * step
    const h = i % 4 === 1 ? 14 : 8
    top.push(`${r(x)} 36`, `${r(x + step / 2)} ${36 - h}`)
    bottom.unshift(
      `${r(right - i * step)} 98`,
      `${r(right - i * step - step / 2)} ${98 + (i % 4 === 2 ? 12 : 7)}`,
    )
  }
  return `M4 67L${left} 36L${top.join('L')}L${right} 36L516 67L${right} 98L${bottom.join('L')}L${left} 98Z`
})()

/** The eight-pointed star behind the banner (centre 260, 66). */
const STAR = (() => {
  const f = (n: number) => r(n)
  const at = (len: number, a: number, side = 0) =>
    `${f(260 + len * Math.cos(a) - side * Math.sin(a))} ${f(66 + len * Math.sin(a) + side * Math.cos(a))}`
  const parts: string[] = []
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2
    const len = i % 2 ? 76 : 64
    const head = len - 16
    parts.push(
      `M${at(18, a, -4)}L${at(head, a, -4)}L${at(head, a, -11)}L${at(len, a)}L${at(head, a, 11)}L${at(head, a, 4)}L${at(18, a, 4)}Z`,
    )
  }
  return parts
})()

const LETTERS = 'CONQUEST'.split('').map((ch, i) => ({ ch, x: 46 + i * 61, y: 88 }))

/** Invented runes either side of the plaque (not any real script). */
const RUNES_L = 'M96 118L104 130L96 142M100 118V142M112 120H122M117 120V142M112 134L122 142'
const RUNES_R = 'M398 118L406 142L414 118M400 132H412M424 118V142M424 130L432 120M424 130L432 142'

const uid = useId()
const id = (name: string) => `chs-${name}-${uid}`

const heights = {
  sm: 'h-11',
  md: 'h-20',
  lg: 'h-32 sm:h-40',
  xl: 'h-32 sm:h-52 lg:h-60',
}
</script>

<template>
  <svg
    :viewBox="props.subtitle ? '0 0 520 152' : '0 0 520 124'"
    class="chs-wordmark block w-auto overflow-visible"
    :class="heights[props.size]"
    focusable="false"
  >
    <defs>
      <linearGradient :id="id('brass')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-ultramarine-100)" />
        <stop offset=".45" style="stop-color: var(--color-ultramarine-300)" />
        <stop offset=".55" style="stop-color: var(--color-ultramarine-500)" />
        <stop offset="1" style="stop-color: var(--color-ultramarine-300)" />
      </linearGradient>
      <linearGradient :id="id('edge')" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style="stop-color: var(--color-ultramarine-200)" />
        <stop offset=".5" style="stop-color: var(--color-ultramarine-500)" />
        <stop offset="1" style="stop-color: var(--color-ultramarine-300)" />
      </linearGradient>
      <linearGradient :id="id('iron')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2c2422" />
        <stop offset=".5" stop-color="#151010" />
        <stop offset="1" stop-color="#070505" />
      </linearGradient>
      <radialGradient :id="id('warp')" cx="50%" cy="50%" r="50%">
        <stop offset="0" style="stop-color: var(--color-gilt-500)" stop-opacity=".7" />
        <stop offset=".6" style="stop-color: var(--color-plasma-600)" stop-opacity=".25" />
        <stop offset="1" style="stop-color: var(--color-plasma-900)" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- warp glow and the eight-pointed star -->
    <ellipse cx="260" cy="66" rx="250" ry="70" :fill="`url(#${id('warp')})`" />
    <g class="chs-wordmark__star">
      <path
        v-for="(d, i) in STAR"
        :key="i"
        :d="d"
        fill="#140d0b"
        :stroke="`url(#${id('edge')})`"
        stroke-width="2"
        stroke-linejoin="miter"
      />
    </g>

    <!-- the banner -->
    <path :d="BANNER" :fill="`url(#${id('iron')})`" stroke="#050303" stroke-width="5" />
    <path
      :d="BANNER"
      fill="none"
      :stroke="`url(#${id('edge')})`"
      stroke-width="2.4"
      stroke-linejoin="miter"
    />
    <path
      d="M18 44H502L512 67L502 90H18L8 67Z"
      fill="none"
      style="stroke: var(--color-gilt-500)"
      stroke-opacity=".75"
      stroke-width="1.6"
    />
    <path d="M24 46H496" stroke="#fff" stroke-opacity=".12" />

    <!-- brass letters with a blood-red underglow -->
    <g class="chs-wordmark__letters" font-size="76" text-anchor="middle">
      <text
        v-for="(l, i) in LETTERS"
        :key="i"
        :x="l.x"
        :y="l.y"
        class="chs-wordmark__letter"
        :fill="`url(#${id('brass')})`"
      >
        {{ l.ch }}
      </text>
    </g>

    <g v-if="props.subtitle" class="chs-wordmark__sub">
      <path
        :d="RUNES_L"
        fill="none"
        style="stroke: var(--color-ultramarine-300)"
        stroke-width="2.4"
        stroke-linecap="square"
      />
      <path
        :d="RUNES_R"
        fill="none"
        style="stroke: var(--color-ultramarine-300)"
        stroke-width="2.4"
        stroke-linecap="square"
      />
      <path
        d="M150 112H370L384 130L370 148H150L136 130Z"
        fill="#100a09"
        :stroke="`url(#${id('edge')})`"
        stroke-width="2.4"
      />
      <text x="260" y="138" text-anchor="middle" font-size="21" letter-spacing="5">
        DECKBUILDER
      </text>
    </g>
  </svg>
</template>
