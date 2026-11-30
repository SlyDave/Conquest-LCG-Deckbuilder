<script setup lang="ts">
/**
 * Necron skin glyphs (24 × 24, currentColor), drawn for this site: a long, angular living-metal
 * mask with slanted eye slits and a slatted jaw for `skull`, and a dynastic key (a pointed loop
 * over a hooked crossbar) for `cog`. Used in dividers and stamped into seals.
 */
const props = withDefaults(defineProps<{ glyph?: 'skull' | 'cog' }>(), { glyph: 'skull' })

const SKULL = [
  // mask outline with a crest slot, eye slits, nose notch and jaw slats cut out
  'M7 2.4H17L19.6 6V11L17.6 14V19L15 21.6H9L6.4 19V14L4.4 11V6Z' +
    'M11.3 3.8H12.7V7.4H11.3Z' +
    'M6.6 8.2L10.7 9.3L10.2 11.3L7.3 10.7Z' +
    'M17.4 8.2L13.3 9.3L13.8 11.3L16.7 10.7Z' +
    'M12 11.6L12.9 13.3H11.1Z' +
    'M9.1 15H10.5V19.4H9.1Z' +
    'M11.3 15H12.7V19.6H11.3Z' +
    'M13.5 15H14.9V19.4H13.5Z',
]

const KEY = [
  // pointed loop with a lozenge window
  'M12 1.2L16.4 5.6L12 10.2L7.6 5.6Z' + 'M12 3.8L14 5.7L12 7.8L10 5.7Z',
  // crossbar with hooked ends
  'M2.6 10.4H21.4V12.4L19.6 14.6V12.4H4.4V14.6L2.6 12.4Z',
  // stem on a stepped foot
  'M10.9 12.4H13.1V19.4L15 20.6V22.4H9V20.6L10.9 19.4Z',
  // side pips
  'M6.4 16.4h1.8v1.8H6.4Z',
  'M15.8 16.4h1.8v1.8h-1.8Z',
]
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="shrink-0">
    <path
      v-for="(d, i) in props.glyph === 'cog' ? KEY : SKULL"
      :key="i"
      :d="d"
      fill="currentColor"
      fill-rule="evenodd"
    />
  </svg>
</template>
