<script setup lang="ts">
/**
 * Tyranid skin screen, laid over CogitatorPanel: the display is a living organ. Veins creep in
 * from two corners, a slit-pupilled eye watches from the top corner and, on screens that
 * flicker, a synaptic pulse swells through the membrane now and then while the eye blinks
 * (CSS, off under prefers-reduced-motion). Purely decorative.
 */
const props = withDefaults(defineProps<{ tone?: 'green' | 'cyan'; flicker?: boolean }>(), {
  tone: 'green',
  flicker: true,
})

// Veins branching out of the bottom-left corner of a 120 × 90 box (mirrored for the top right).
const VEINS = [
  'M0 90 C14 80 18 66 34 60 S56 50 62 34',
  'M34 60 C44 66 58 64 70 72',
  'M0 90 C8 70 4 56 12 40 S10 20 18 8',
  'M12 40 C20 38 26 30 28 22',
  'M0 90 C22 88 40 92 60 84 S86 80 100 88',
  'M62 34 C70 30 72 22 82 18',
]
</script>

<template>
  <div class="tyr-screen" :data-tone="props.tone" aria-hidden="true">
    <svg class="tyr-screen__veins tyr-screen__veins--bl" viewBox="0 0 120 90">
      <g fill="none" stroke-linecap="round">
        <path v-for="(d, i) in VEINS" :key="`s${i}`" :d="d" class="tyr-screen__vein-shadow" />
        <path v-for="(d, i) in VEINS" :key="`v${i}`" :d="d" class="tyr-screen__vein" />
      </g>
    </svg>
    <svg class="tyr-screen__veins tyr-screen__veins--tr" viewBox="0 0 120 90">
      <g fill="none" stroke-linecap="round">
        <path v-for="(d, i) in VEINS" :key="`v${i}`" :d="d" class="tyr-screen__vein" />
      </g>
    </svg>
    <svg class="tyr-screen__eye" viewBox="0 0 32 20">
      <path d="M1 10C7 2 25 2 31 10C25 18 7 18 1 10Z" class="tyr-screen__eye-white" />
      <ellipse cx="16" cy="10" rx="6.2" ry="6.2" class="tyr-screen__iris" />
      <path d="M16 4.2C17.4 7 17.4 13 16 15.8C14.6 13 14.6 7 16 4.2Z" class="tyr-screen__pupil" />
      <circle cx="18.4" cy="7.6" r="1.1" class="tyr-screen__glint" />
      <path
        v-if="props.flicker"
        d="M1 10C7 2 25 2 31 10C25 18 7 18 1 10Z"
        class="tyr-screen__lid"
      />
      <path d="M1 10C7 2 25 2 31 10C25 18 7 18 1 10Z" class="tyr-screen__eye-rim" />
    </svg>
    <span v-if="props.flicker" class="tyr-screen__pulse" />
  </div>
</template>
