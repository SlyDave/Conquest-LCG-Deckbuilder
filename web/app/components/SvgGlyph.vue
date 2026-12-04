<script setup lang="ts">
import type { Glyph } from '~/utils/glyphs'

/** Renders one of our own 24 × 24 glyphs in currentColor. Decorative unless `label` is set. */
const props = defineProps<{ glyph: Glyph; label?: string }>()
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    :role="props.label ? 'img' : undefined"
    :aria-label="props.label"
    :aria-hidden="props.label ? undefined : 'true'"
    focusable="false"
    class="shrink-0"
  >
    <path
      v-for="(d, i) in props.glyph.fill ?? []"
      :key="`f${i}`"
      :d="d"
      fill="currentColor"
      fill-rule="evenodd"
    />
    <path
      v-for="(d, i) in props.glyph.stroke ?? []"
      :key="`s${i}`"
      :d="d"
      fill="none"
      stroke="currentColor"
      stroke-width="2.2"
      stroke-linecap="square"
    />
  </svg>
</template>
