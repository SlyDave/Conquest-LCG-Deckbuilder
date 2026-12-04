<script setup lang="ts">
/**
 * Eldar skin wordmark: CONQUEST in flowing uncial letters cradled by a sweeping wraithbone
 * crescent, with a fine arc above, spirit stones set at the centre and tips, and the subtitle
 * on an emerald ribbon. Hand-drawn for this site; the bone takes the theme's trim scale, the
 * ribbon its accent and the stones its glow. Rendered inside AppWordmark, which carries the
 * accessible name.
 */
const props = withDefaults(
  defineProps<{ size?: 'sm' | 'md' | 'lg' | 'xl'; subtitle?: boolean }>(),
  { size: 'md', subtitle: true },
)

const LETTERS = 'CONQUEST'.split('').map((ch, i) => ({ ch, x: 49 + i * 60.3 }))

const uid = useId()
const id = (name: string) => `eldar-${name}-${uid}`

const heights = {
  sm: 'h-11',
  md: 'h-20',
  lg: 'h-32 sm:h-40',
  xl: 'h-32 sm:h-52 lg:h-60',
}
</script>

<template>
  <svg
    :viewBox="props.subtitle ? '0 0 520 156' : '0 0 520 132'"
    class="eldar-wordmark block w-auto overflow-visible"
    :class="heights[props.size]"
    focusable="false"
  >
    <defs>
      <linearGradient :id="id('bone')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-gilt-50)" />
        <stop offset=".55" style="stop-color: var(--color-gilt-200)" />
        <stop offset="1" style="stop-color: var(--color-gilt-500)" />
      </linearGradient>
      <radialGradient :id="id('stone')" cx="40%" cy="32%" r="70%">
        <stop offset="0" stop-color="#fff" stop-opacity=".9" />
        <stop offset=".25" style="stop-color: var(--color-plasma-300)" />
        <stop offset=".7" style="stop-color: var(--color-plasma-600)" />
        <stop offset="1" style="stop-color: var(--color-plasma-900)" />
      </radialGradient>
      <linearGradient :id="id('ribbon')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-ultramarine-600)" />
        <stop offset="1" style="stop-color: var(--color-ultramarine-900)" />
      </linearGradient>
    </defs>

    <!-- fine arc above the letters, curling at both ends -->
    <g class="eldar-wordmark__bone" :fill="`url(#${id('bone')})`">
      <path d="M44 30C160 2 360 2 476 30C360 12 160 12 44 30Z" />
      <path
        d="M44 30C36 32 30 28 32 22C33.4 18 38 18 39 21C36 21 35 25 38 26.6C40 27.6 42 28 44 30Z"
      />
      <path
        d="M476 30C484 32 490 28 488 22C486.6 18 482 18 481 21C484 21 485 25 482 26.6C480 27.6 478 28 476 30Z"
      />
      <!-- the great crescent below -->
      <path d="M4 64C108 128 412 128 516 64C412 112 108 112 4 64Z" />
    </g>
    <path
      d="M4 64C108 128 412 128 516 64C412 112 108 112 4 64Z"
      fill="none"
      stroke="#04140d"
      stroke-opacity=".7"
      stroke-width="1.5"
    />

    <!-- spirit stones: tips and a large one in an almond setting at the centre -->
    <g stroke="#04140d" stroke-width="1.4">
      <circle cx="8" cy="66" r="5" :fill="`url(#${id('stone')})`" />
      <circle cx="512" cy="66" r="5" :fill="`url(#${id('stone')})`" />
      <path
        d="M260 86C273 97 273 117 260 129C247 117 247 97 260 86Z"
        :fill="`url(#${id('bone')})`"
      />
      <path
        d="M260 93C267.4 101 267.4 114 260 122C252.6 114 252.6 101 260 93Z"
        :fill="`url(#${id('stone')})`"
      />
    </g>

    <g class="eldar-wordmark__letters" font-size="64" text-anchor="middle">
      <text
        v-for="(l, i) in LETTERS"
        :key="i"
        :x="l.x"
        y="84"
        class="eldar-wordmark__letter"
        :fill="`url(#${id('bone')})`"
      >
        {{ l.ch }}
      </text>
    </g>

    <g v-if="props.subtitle" class="eldar-wordmark__sub">
      <path
        d="M132 142C206 128 314 128 388 142C314 156 206 156 132 142Z"
        :fill="`url(#${id('ribbon')})`"
        stroke="#04140d"
        stroke-width="1.2"
      />
      <text x="260" y="146.5" text-anchor="middle" font-size="13" letter-spacing="5">
        DECKBUILDER
      </text>
    </g>
  </svg>
</template>
