<script setup lang="ts">
/**
 * Ork skin glyphs (24 × 24, currentColor), drawn for this site: a heavy-browed skull with
 * tusks for `skull`, and a crude dag-toothed scrap cog with a bolt for `cog`. Used in
 * dividers and stamped into seals.
 */
const props = withDefaults(defineProps<{ glyph?: 'skull' | 'cog' }>(), { glyph: 'skull' })

const SKULL = [
  // cranium with a heavy brow, angry slanted eye holes and a nose hole
  'M4.6 9.4C4.4 5 7.6 2.4 12 2.4s7.6 2.6 7.4 7L18 13.6H6Z' +
    'M6.6 8.2l4.6 1.6-.6 2.2-3.6-.5Z' +
    'M17.4 8.2l-4.6 1.6.6 2.2 3.6-.5Z' +
    'M12 11.6l1 1.6h-2Z',
  // underslung jaw with square teef
  'M5.4 14.6h13.2l-1 5.2-2.6 1.8H9l-2.6-1.8Z' +
    'M8 15.8h1.7v2.6H8Z' +
    'M11.15 15.8h1.7v2.6h-1.7Z' +
    'M14.3 15.8H16v2.6h-1.7Z',
  // tusks jutting up past the cheeks
  'M6.4 16.2L2.4 9.6l4.8 4.8Z',
  'M17.6 16.2l4-6.6-4.8 4.8Z',
]

/** Saw-toothed cog: uneven dag teeth around a bolted hub. */
const COG = (() => {
  const teeth = 9
  const pts: string[] = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2 - Math.PI / 2
    const next = ((i + 1) / teeth) * Math.PI * 2 - Math.PI / 2
    const tip = 11.2 - (i % 3) * 0.5
    const root = 7.4
    const lean = (next - a) * 0.3
    pts.push(`${(12 + root * Math.cos(a)).toFixed(2)} ${(12 + root * Math.sin(a)).toFixed(2)}`)
    pts.push(
      `${(12 + tip * Math.cos(a + lean)).toFixed(2)} ${(12 + tip * Math.sin(a + lean)).toFixed(2)}`,
    )
  }
  const hub = 'M12 8.6l2.95 1.7v3.4L12 15.4l-2.95-1.7v-3.4Z'
  return [`M${pts.join('L')}Z${hub}`, 'M12 10.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8Z']
})()
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="shrink-0">
    <path
      v-for="(d, i) in props.glyph === 'cog' ? COG : SKULL"
      :key="i"
      :d="d"
      fill="currentColor"
      fill-rule="evenodd"
    />
  </svg>
</template>
