<script setup lang="ts">
/**
 * Eldar skin screen dressing, laid over CogitatorPanel: a psychic crystal matrix held in
 * wraithbone. Sweeping bone brackets curl into two corners, a spirit stone sits in the frame
 * and, on screens that flicker, a soft psychic shimmer passes over the crystal now and then
 * (CSS, off under prefers-reduced-motion). Purely decorative.
 */
const props = withDefaults(defineProps<{ tone?: 'green' | 'cyan'; flicker?: boolean }>(), {
  tone: 'green',
  flicker: true,
})

/** A tapering wraithbone sweep along two edges of a corner, ending in a curl. */
const SWEEP =
  'M2 46C2 20 16 4 44 2C24 8 8 20 6 40C5.6 43 4 46 2 46Z' +
  'M44 2C50 1.6 54 4 54 8C54 11 51 12.4 49 11C51.4 10 51.6 6.4 48 5.4C46.6 5 45 4.4 44 2Z'
</script>

<template>
  <div class="eldar-screen" aria-hidden="true">
    <svg class="eldar-screen__sweep eldar-screen__sweep--tl" viewBox="0 0 56 48">
      <path :d="SWEEP" />
    </svg>
    <svg class="eldar-screen__sweep eldar-screen__sweep--br" viewBox="0 0 56 48">
      <path :d="SWEEP" />
    </svg>
    <span class="eldar-screen__stone" />
    <span v-if="props.flicker" class="eldar-screen__shimmer" :data-tone="props.tone" />
  </div>
</template>
