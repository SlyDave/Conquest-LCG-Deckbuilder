<script setup lang="ts">
/**
 * T'au skin glyphs (24 × 24, currentColor), drawn for this site: a gun drone (domed saucer
 * with a sensor lens and antenna) for `skull`, and a rising-sun roundel for the Greater Good
 * for `cog`. Original shapes, not any official sept or caste symbol.
 */
const props = withDefaults(defineProps<{ glyph?: 'skull' | 'cog' }>(), { glyph: 'skull' })

const DRONE = [
  // dome with the sensor lens cut out
  'M6.8 10.6A5.2 4.8 0 0 1 17.2 10.6Z' + 'M12 6.6a1.7 1.7 0 1 0 0 3.4a1.7 1.7 0 1 0 0-3.4Z',
  // saucer rim with two running lights cut out
  'M3.6 11.4H20.4A1.7 1.7 0 0 1 20.4 14.8H3.6A1.7 1.7 0 0 1 3.6 11.4Z' +
    'M5.8 12.4a.7.7 0 1 0 0 1.4a.7.7 0 1 0 0-1.4Z' +
    'M18.2 12.4a.7.7 0 1 0 0 1.4a.7.7 0 1 0 0-1.4Z',
  // underslung twin guns
  'M8.4 15.6H15.6L14.4 17.8H9.6Z',
  'M10.2 17.8H11.4V21H10.2ZM12.6 17.8H13.8V21H12.6Z',
  // antenna
  'M15.1 6.6L17.7 2.6L18.6 3.1L16 7.1Z',
]

const ROUNDEL = [
  // ring
  'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20Z' + 'M12 3.9a8.1 8.1 0 1 1 0 16.2a8.1 8.1 0 1 1 0-16.2Z',
  // rising sun over two horizon bands
  'M8.6 13.4A3.4 3.4 0 0 1 15.4 13.4Z',
  'M5.2 14.4H18.8V15.9H5.2Z',
  'M7.4 17H16.6V18.2H7.4Z',
]
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="shrink-0">
    <path
      v-for="(d, i) in props.glyph === 'cog' ? ROUNDEL : DRONE"
      :key="i"
      :d="d"
      fill="currentColor"
      fill-rule="evenodd"
    />
  </svg>
</template>
