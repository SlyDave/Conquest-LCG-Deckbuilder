<script setup lang="ts">
/**
 * Tyranid skin wordmark: CONQUEST grown rather than built. Bone-carapace letters fused onto a
 * purple, veined membrane, a ridge of curved spines along its back, scything talons at either
 * end and ichor dripping from its belly. Hand-drawn for this site, in the theme's accent
 * (flesh), trim (bone) and glow (ichor) scales. Rendered inside AppWordmark, which carries the
 * accessible name.
 */
const props = withDefaults(
  defineProps<{ size?: 'sm' | 'md' | 'lg' | 'xl'; subtitle?: boolean }>(),
  { size: 'md', subtitle: true },
)

const r = (n: number) => Math.round(n * 10) / 10

/** Spines along the dorsal ridge: base x, height, lean. */
const SPINES = [
  [44, 22, 9],
  [92, 30, 12],
  [146, 24, 10],
  [204, 34, 13],
  [262, 28, 11],
  [318, 36, 14],
  [376, 26, 10],
  [430, 30, 12],
  [478, 20, 8],
].map(([x, h, lean]) => {
  const y = 34 + Math.abs(260 - x!) * 0.03
  return `M${r(x! - 9)} ${r(y + 4)}Q${r(x! - 2)} ${r(y - h! * 0.4)} ${r(x! + lean!)} ${r(y - h!)}Q${r(x! + 2)} ${r(y - h! * 0.3)} ${r(x! + 9)} ${r(y + 4)}Z`
})

/** Ichor drips hanging from the membrane's belly: x, top y, length. */
const DRIPS = [
  [78, 100, 16],
  [150, 103, 24],
  [236, 104, 12],
  [300, 104, 28],
  [388, 102, 18],
  [452, 99, 12],
].map(([x, y, len]) => ({
  d: `M${x! - 5} ${y}C${x! - 3} ${y! + 6} ${x! - 4.5} ${y! + len! - 6} ${x} ${y! + len!}C${x! + 4.5} ${y! + len! - 6} ${x! + 3} ${y! + 6} ${x! + 5} ${y}Z`,
  hx: x! - 1.4,
  hy: y! + len! - 5,
}))

/** Letters: each a separate carapace plate, slightly swollen and tilted. */
const LETTERS = 'CONQUEST'.split('').map((ch, i) => ({
  ch,
  x: 42 + i * 62,
  y: 92 + [2, -3, 1, -4, 3, -2, 2, 0][i]!,
  rot: [-4, 2, -2, 3, -3, 2, -3, 4][i]!,
}))

const uid = useId()
const id = (name: string) => `tyr-${name}-${uid}`

const heights = {
  sm: 'h-11',
  md: 'h-20',
  lg: 'h-32 sm:h-40',
  xl: 'h-32 sm:h-52 lg:h-60',
}
</script>

<template>
  <svg
    :viewBox="props.subtitle ? '0 0 520 150' : '0 0 520 128'"
    class="tyr-wordmark block w-auto overflow-visible"
    :class="heights[props.size]"
    focusable="false"
  >
    <defs>
      <linearGradient :id="id('flesh')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-ultramarine-500)" />
        <stop offset=".55" style="stop-color: var(--color-ultramarine-800)" />
        <stop offset="1" style="stop-color: var(--color-ultramarine-950)" />
      </linearGradient>
      <linearGradient :id="id('bone')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-gilt-50)" />
        <stop offset=".5" style="stop-color: var(--color-gilt-200)" />
        <stop offset="1" style="stop-color: var(--color-gilt-400)" />
      </linearGradient>
      <linearGradient :id="id('spine')" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" style="stop-color: var(--color-ultramarine-900)" />
        <stop offset=".6" style="stop-color: var(--color-gilt-500)" />
        <stop offset="1" style="stop-color: var(--color-gilt-100)" />
      </linearGradient>
      <linearGradient :id="id('ichor')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-plasma-500)" />
        <stop offset="1" style="stop-color: var(--color-plasma-300)" />
      </linearGradient>
      <filter :id="id('mottle')" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="4" />
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.3" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
    </defs>

    <g class="tyr-wordmark__body">
      <!-- dorsal spines, behind the membrane -->
      <path
        v-for="(d, i) in SPINES"
        :key="i"
        :d="d"
        :fill="`url(#${id('spine')})`"
        stroke="#14061d"
        stroke-width="2"
      />
      <!-- scything talons at either end -->
      <path
        d="M30 74C14 66 6 48 10 22C14 40 22 52 40 58Z"
        :fill="`url(#${id('spine')})`"
        stroke="#14061d"
        stroke-width="2.5"
      />
      <path
        d="M490 74C506 66 514 48 510 22C506 40 498 52 480 58Z"
        :fill="`url(#${id('spine')})`"
        stroke="#14061d"
        stroke-width="2.5"
      />
      <!-- the membrane: a swollen, uneven body of flesh -->
      <path
        d="M24 66C22 44 44 36 80 38C120 34 160 30 206 34C250 28 300 30 340 34C390 30 450 36 480 42C502 48 502 74 494 90C486 104 450 104 410 102C360 108 300 106 250 106C200 108 150 106 104 104C64 106 30 100 24 66Z"
        :fill="`url(#${id('flesh')})`"
        stroke="#14061d"
        stroke-width="3"
      />
      <path
        d="M24 66C22 44 44 36 80 38C120 34 160 30 206 34C250 28 300 30 340 34C390 30 450 36 480 42C502 48 502 74 494 90C486 104 450 104 410 102C360 108 300 106 250 106C200 108 150 106 104 104C64 106 30 100 24 66Z"
        fill="#000"
        opacity=".4"
        :filter="`url(#${id('mottle')})`"
      />
      <!-- veins -->
      <g
        fill="none"
        stroke-linecap="round"
        class="tyr-wordmark__veins"
        style="stroke: var(--color-plasma-300)"
      >
        <path d="M40 80C70 70 90 88 120 76S170 60 196 72" stroke-width="1.6" />
        <path d="M232 52C260 64 280 46 304 58S350 74 372 62" stroke-width="1.4" />
        <path d="M390 88C410 76 440 86 470 70" stroke-width="1.4" />
        <path d="M120 76C126 64 122 52 132 44M304 58C310 70 306 84 316 94" stroke-width="1" />
      </g>
      <!-- glossy top edge -->
      <path
        d="M40 44C80 36 140 34 206 37C260 31 330 33 400 36C440 36 470 40 484 46"
        fill="none"
        stroke="#fff"
        stroke-opacity=".28"
        stroke-width="2"
        stroke-linecap="round"
      />
      <!-- ichor drips -->
      <g v-for="(drip, i) in DRIPS" :key="i">
        <path :d="drip.d" :fill="`url(#${id('ichor')})`" stroke="#14061d" stroke-width="1.2" />
        <ellipse :cx="drip.hx" :cy="drip.hy" rx="1.2" ry="2" fill="#fff" opacity=".6" />
      </g>
      <!-- nodules -->
      <g style="fill: var(--color-gilt-200)" stroke="#14061d" stroke-width="1">
        <circle cx="36" cy="82" r="3.4" />
        <circle cx="46" cy="90" r="2.4" />
        <circle cx="486" cy="80" r="3.4" />
        <circle cx="476" cy="90" r="2.4" />
      </g>
    </g>

    <!-- carapace letters: dark outline, bone face, a glossy ridge -->
    <g class="tyr-wordmark__letters" font-size="92" text-anchor="middle">
      <text
        v-for="(l, i) in LETTERS"
        :key="i"
        :x="l.x"
        :y="l.y"
        :transform="`rotate(${l.rot} ${l.x} ${l.y - 30})`"
        class="tyr-wordmark__letter"
        :fill="`url(#${id('bone')})`"
      >
        {{ l.ch }}
      </text>
    </g>

    <g v-if="props.subtitle" class="tyr-wordmark__sub">
      <path
        d="M140 124C190 116 330 116 380 124C384 134 382 142 378 148C330 142 190 142 142 148C138 140 136 132 140 124Z"
        :fill="`url(#${id('flesh')})`"
        stroke="#14061d"
        stroke-width="2"
      />
      <path
        d="M146 128C200 121 320 121 374 128M146 144C200 138 320 138 374 144"
        fill="none"
        stroke="#fff"
        stroke-opacity=".18"
        stroke-width="1"
      />
      <text x="260" y="142" text-anchor="middle" font-size="20" letter-spacing="5">
        DECKBUILDER
      </text>
    </g>
  </svg>
</template>
