<script setup lang="ts">
/**
 * Dark Eldar skin glyphs (24 × 24, currentColor), drawn for this site: a barbed kabalite
 * blade rune with a swept, hooked guard for `skull`, and a ring of hooked razor blades for
 * `cog`. Used in dividers and stamped into seals.
 */
const props = withDefaults(defineProps<{ glyph?: 'skull' | 'cog' }>(), { glyph: 'skull' })

const BLADE = [
  // narrow blade with two backward barbs
  'M12 1.4L14.1 6.2L13.3 14.6H10.7L9.9 6.2Z' +
    'M13.7 7.6L16.6 5.6L13.5 10.4Z' +
    'M10.3 7.6L7.4 5.6L10.5 10.4Z',
  // guard swept up into hooks at both tips
  'M3.4 11.6C6 14.2 9 14.9 12 14.9S18 14.2 20.6 11.6L22.2 8.2L20.6 16C18 16.9 15 17.2 12 17.2S6 16.9 3.4 16L1.8 8.2Z',
  // grip and a diamond pommel
  'M11.1 17.2h1.8v2.5h-1.8Z',
  'M12 19.4L13.7 21.1L12 22.8L10.3 21.1Z',
]

/** Razor ring: a thin ring with seven blades hooking the same way round. */
const RING = (() => {
  const n = 7
  const p = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180
    return `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`
  }
  const blades: string[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 - 90
    blades.push(
      `M${p(5.6, a - 13)}Q${p(9.6, a - 4)} ${p(11.4, a + 26)}Q${p(8.6, a + 12)} ${p(5.6, a + 13)}Z`,
    )
  }
  const ring =
    `M${p(6.2, 0)}A6.2 6.2 0 1 1 ${p(6.2, 180)}A6.2 6.2 0 1 1 ${p(6.2, 0)}Z` +
    `M${p(4.2, 0)}A4.2 4.2 0 1 0 ${p(4.2, 180)}A4.2 4.2 0 1 0 ${p(4.2, 0)}Z`
  return [blades.join(''), ring, 'M12 9.6L13.4 12L12 14.4L10.6 12Z']
})()
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="shrink-0">
    <path
      v-for="(d, i) in props.glyph === 'cog' ? RING : BLADE"
      :key="i"
      :d="d"
      fill="currentColor"
      fill-rule="evenodd"
    />
  </svg>
</template>
