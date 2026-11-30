<script setup lang="ts">
/**
 * T'au skin screen furniture, laid over CogitatorPanel: the readout becomes a hologram thrown
 * by a projector in the bottom edge, with rounded corner arcs, a faint light cone and, on
 * screens that flicker, a rare shimmer rising through the projection (CSS, off under
 * prefers-reduced-motion). Purely decorative.
 */
const props = withDefaults(defineProps<{ tone?: 'green' | 'cyan'; flicker?: boolean }>(), {
  tone: 'green',
  flicker: true,
})

/** Rounded top-left corner arc with a tick; the other three are mirrored in CSS. */
const ARC = 'M1.5 20V12A10.5 10.5 0 0 1 12 1.5H20M6 9.5A4 4 0 0 1 9.5 6'
</script>

<template>
  <div class="tau-screen" :data-tone="props.tone" aria-hidden="true">
    <span class="tau-screen__cone" />
    <svg
      v-for="corner in ['tl', 'tr', 'bl', 'br']"
      :key="corner"
      viewBox="0 0 22 22"
      class="tau-screen__arc"
      :data-corner="corner"
    >
      <path :d="ARC" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
    </svg>
    <span class="tau-screen__emitter" />
    <span v-if="props.flicker" class="tau-screen__shimmer" />
  </div>
</template>
