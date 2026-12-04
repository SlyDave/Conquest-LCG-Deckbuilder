<script setup lang="ts">
/**
 * Eldar skin glyphs (24 × 24, currentColor), drawn for this site: a spirit stone in a
 * wraithbone setting with swept wings for `skull`, and a ringed path rune (crescent, stem and
 * star-point) for `cog`. Used in dividers and stamped into seals.
 */
const props = withDefaults(defineProps<{ glyph?: 'skull' | 'cog' }>(), { glyph: 'skull' })

const STONE = [
  // almond setting with the stone inside
  'M12 1.6C17.4 6.8 17.4 17.2 12 22.4C6.6 17.2 6.6 6.8 12 1.6Z' +
    'M12 4.4C15.2 8.4 15.2 15.6 12 19.6C8.8 15.6 8.8 8.4 12 4.4Z',
  'M12 7.2C14 10.2 14 13.8 12 16.8C10 13.8 10 10.2 12 7.2Z',
  // swept wraithbone wings
  'M7.3 8.6C3.2 9.8 1.6 13.4 2.6 17.6C3.6 14.6 5.4 12.9 7.6 12.3Z',
  'M16.7 8.6C20.8 9.8 22.4 13.4 21.4 17.6C20.4 14.6 18.6 12.9 16.4 12.3Z',
]

const RUNE = [
  // ring
  'M12 1.8A10.2 10.2 0 1 1 12 22.2A10.2 10.2 0 1 1 12 1.8Z' +
    'M12 3.5A8.5 8.5 0 1 0 12 20.5A8.5 8.5 0 1 0 12 3.5Z',
  // crescent cup
  'M6.4 8.6C7 14.4 17 14.4 17.6 8.6C15.8 12 8.2 12 6.4 8.6Z',
  // stem with a swept foot
  'M11.2 12.4H12.8V17.2C13.8 17.6 14.8 18.4 15.4 19.4C14.2 18.9 13 18.7 12 18.7S9.8 18.9 8.6 19.4C9.2 18.4 10.2 17.6 11.2 17.2Z',
  // star-point above the cup
  'M12 4.6L13.3 6.9L12 9.2L10.7 6.9Z',
]
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="shrink-0">
    <path
      v-for="(d, i) in props.glyph === 'cog' ? RUNE : STONE"
      :key="i"
      :d="d"
      fill="currentColor"
      fill-rule="evenodd"
    />
  </svg>
</template>
