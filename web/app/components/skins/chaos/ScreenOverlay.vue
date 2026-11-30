<script setup lang="ts">
/**
 * Chaos skin screen, laid over CogitatorPanel: a warp-tainted display. Barbed brass brackets
 * hold the glass at each corner, a lidless eye stares from the top corner, a band of
 * corrupted runes smoulders along the bottom and, on screens that flicker, a warp tear
 * crosses the glass now and then (CSS, off under prefers-reduced-motion). Purely decorative.
 */
const props = withDefaults(defineProps<{ tone?: 'green' | 'cyan'; flicker?: boolean }>(), {
  tone: 'green',
  flicker: true,
})

const CORNERS = ['tl', 'tr', 'bl', 'br'] as const

/** Invented runes (not any real script), each a few strokes in a 10 × 14 cell. */
const RUNES = [
  'M2 1L8 7L2 13M5 1V13',
  'M1 2H9M5 2V13M2 9L8 13',
  'M2 13L5 1L8 13M3 8H7',
  'M1 1L9 13M9 1L1 13M5 1V5',
  'M2 1V13M2 7L8 2M2 7L8 12',
  'M5 1L9 7L5 13L1 7Z',
  'M1 4H9M1 10H9M3 1L7 13',
  'M8 1L2 7L8 13M2 7H9',
]
const runeRow = Array.from({ length: 16 }, (_, i) => RUNES[(i * 5) % RUNES.length]!)
</script>

<template>
  <div class="chs-screen" :data-tone="props.tone" aria-hidden="true">
    <svg
      v-for="c in CORNERS"
      :key="c"
      class="chs-screen__corner"
      :class="`chs-screen__corner--${c}`"
      viewBox="0 0 22 22"
    >
      <path d="M0 0H22L16 4H4V16L0 22Z" class="chs-screen__brass" />
      <path d="M4 4L14 9.5L9.5 14Z" class="chs-screen__barb" />
    </svg>
    <svg class="chs-screen__eye" viewBox="0 0 32 22">
      <path
        d="M16 1V4M6 3L8 6M26 3L24 6M1 9L4 10M31 9L28 10"
        class="chs-screen__lashes"
        fill="none"
      />
      <path d="M1 13C7 4 25 4 31 13C25 21 7 21 1 13Z" class="chs-screen__eye-white" />
      <circle cx="16" cy="13" r="5.6" class="chs-screen__iris" />
      <path
        d="M16 8C17.1 10.6 17.1 15.4 16 18C14.9 15.4 14.9 10.6 16 8Z"
        class="chs-screen__pupil"
      />
      <path d="M1 13C7 4 25 4 31 13C25 21 7 21 1 13Z" class="chs-screen__eye-rim" />
    </svg>
    <svg class="chs-screen__runes" :viewBox="`0 0 ${runeRow.length * 14} 14`">
      <path
        v-for="(d, i) in runeRow"
        :key="i"
        :d="d"
        :transform="`translate(${i * 14} 0)`"
        fill="none"
      />
    </svg>
    <span v-if="props.flicker" class="chs-screen__tear" />
  </div>
</template>
