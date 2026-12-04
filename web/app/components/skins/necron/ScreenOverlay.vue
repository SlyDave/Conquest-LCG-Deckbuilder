<script setup lang="ts">
/**
 * Necron skin screen furniture, laid over CogitatorPanel: stepped corner brackets, a column of
 * tomb glyphs down the right edge, a faint circuit trace and, on screens that flicker, a rare
 * gauss sweep (CSS, off under prefers-reduced-motion). Purely decorative.
 */
const props = withDefaults(defineProps<{ tone?: 'green' | 'cyan'; flicker?: boolean }>(), {
  tone: 'green',
  flicker: true,
})

/** Stepped bracket for the top-left corner; the other three are mirrored in CSS. */
const BRACKET = 'M1 22V7L7 1H22M5 16V9.5L9.5 5H16'

/** Glyph rows for the right-edge column, repeated down the screen (pattern in CSS). */
const GLYPHS = [
  'M1 2h6v1.4H1Z',
  'M4 6l2.2 2.2L4 10.4 1.8 8.2Z',
  'M1.4 13h1.6v1.6H1.4ZM5 13h1.6v1.6H5Z',
  'M3.3 17h1.4v5H3.3ZM1 18.4h6v1.2H1Z',
  'M4 25l2.6 3.2H1.4Z',
  'M1 31h6v1.4H1Z',
  'M2 35a2 2 0 1 0 4 0a2 2 0 1 0-4 0Z',
]
</script>

<template>
  <div class="necron-screen" :data-tone="props.tone" aria-hidden="true">
    <svg
      v-for="corner in ['tl', 'tr', 'bl', 'br']"
      :key="corner"
      viewBox="0 0 24 24"
      class="necron-screen__bracket"
      :data-corner="corner"
    >
      <path :d="BRACKET" fill="none" stroke="currentColor" stroke-width="1.4" />
    </svg>
    <svg class="necron-screen__column" viewBox="0 0 8 40" preserveAspectRatio="xMidYMin meet">
      <path v-for="(d, i) in GLYPHS" :key="i" :d="d" fill="currentColor" />
    </svg>
    <svg class="necron-screen__trace" viewBox="0 0 120 40">
      <path
        d="M0 6H38L46 14H86L92 8H120M60 14V24L66 30H96"
        fill="none"
        stroke="currentColor"
        stroke-width=".8"
      />
      <circle cx="96" cy="30" r="2" fill="currentColor" />
      <circle cx="38" cy="6" r="1.4" fill="currentColor" />
    </svg>
    <span v-if="props.flicker" class="necron-screen__sweep" />
  </div>
</template>
