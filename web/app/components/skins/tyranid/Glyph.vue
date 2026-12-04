<script setup lang="ts">
/**
 * Tyranid skin glyphs (24 × 24, currentColor), drawn for this site: a crested xenos head with
 * swept-back horns, slanted eyes and hooked mandibles for `skull`, and a hive node (a spore
 * nucleus ringed by curved talons) for `cog`. Used in dividers and stamped into seals.
 */
const props = withDefaults(defineProps<{ glyph?: 'skull' | 'cog' }>(), { glyph: 'skull' })

const HEAD = [
  // domed carapace crest with horns at the temples; eyes and a crest groove cut out
  'M12 1.6C15.5 3 18.6 5.6 19.4 9.4L22.4 6.6L20.6 12C20 14 18.4 15.4 16.6 16H7.4' +
    'C5.6 15.4 4 14 3.4 12L1.6 6.6L4.6 9.4C5.4 5.6 8.5 3 12 1.6Z' +
    'M6.4 10.2Q8.8 9.4 10.6 11.6Q8 12.2 6.4 10.2Z' +
    'M17.6 10.2Q15.2 9.4 13.4 11.6Q16 12.2 17.6 10.2Z' +
    'M11.5 4.4L12 3.6L12.5 4.4L12.35 8.4H11.65Z',
  // hooked mandibles and a central fang
  'M7 16.8H10.6L9.6 19.2L8.6 22.6L7.6 19.4Z',
  'M17 16.8H13.4L14.4 19.2L15.4 22.6L16.4 19.4Z',
  'M11.1 16.8H12.9L12 19.8Z',
]

/** Hive node: a nucleus with a hole, ringed by five talons sweeping the same way. */
const NODE = (() => {
  const f = (n: number) => n.toFixed(2)
  const at = (r: number, a: number) => `${f(12 + r * Math.cos(a))} ${f(12 + r * Math.sin(a))}`
  const talons: string[] = []
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2
    talons.push(
      `M${at(4.4, a - 0.42)}Q${at(9.6, a - 0.05)} ${at(11.4, a + 0.62)}` +
        `Q${at(8, a + 0.3)} ${at(4.4, a + 0.42)}Z`,
    )
  }
  return [
    talons.join(''),
    'M12 7.6a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 0 1 0-8.8ZM12 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z',
  ]
})()
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="shrink-0">
    <path
      v-for="(d, i) in props.glyph === 'cog' ? NODE : HEAD"
      :key="i"
      :d="d"
      fill="currentColor"
      fill-rule="evenodd"
    />
  </svg>
</template>
