<script setup lang="ts">
/**
 * Chaos skin glyphs (24 × 24, currentColor), drawn for this site: a horned skull for `skull`
 * and an eight-pointed star (eight arrows round a ring) for `cog`. Used in dividers and
 * stamped into seals.
 */
const props = withDefaults(defineProps<{ glyph?: 'skull' | 'cog' }>(), { glyph: 'skull' })

const SKULL = [
  // horns sweeping up and out from the temples
  'M7.4 9.2C5 8 3 5.6 2.2 1.6C4.2 4.2 6.4 5.4 8.8 6Z',
  'M16.6 9.2C19 8 21 5.6 21.8 1.6C19.8 4.2 17.6 5.4 15.2 6Z',
  // cranium with angry eye sockets and a nose hole
  'M12 4.4C16.2 4.4 18.6 7.4 18.4 11.2C18.3 13 17.6 14.2 16.6 15V17.4H7.4V15' +
    'C6.4 14.2 5.7 13 5.6 11.2C5.4 7.4 7.8 4.4 12 4.4Z' +
    'M7.6 10.6L10.8 11.4L10.2 13.4L8 13Z' +
    'M16.4 10.6L13.2 11.4L13.8 13.4L16 13Z' +
    'M12 13.6L12.9 15.4H11.1Z',
  // jaw and teeth
  'M8 18.2H16V20.4L15 21.8H9L8 20.4Z' +
    'M10.1 18.2h.6v2.4h-.6Z' +
    'M11.7 18.2h.6v2.8h-.6Z' +
    'M13.3 18.2h.6v2.4h-.6Z',
]

/** Eight arrows radiating from a ring: shafts and heads as separate, non-overlapping shapes. */
const STAR = (() => {
  const f = (n: number) => n.toFixed(2)
  const at = (r: number, a: number, side = 0) => {
    const x = 12 + r * Math.cos(a) - side * Math.sin(a)
    const y = 12 + r * Math.sin(a) + side * Math.cos(a)
    return `${f(x)} ${f(y)}`
  }
  const spokes: string[] = []
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2
    const len = i % 2 ? 10.4 : 11.6
    const shaftEnd = len - 3.4
    spokes.push(
      `M${at(3.9, a, -0.7)}L${at(shaftEnd, a, -0.7)}L${at(shaftEnd, a, 0.7)}L${at(3.9, a, 0.7)}Z`,
      `M${at(shaftEnd - 0.01, a, -2.1)}L${at(len, a)}L${at(shaftEnd - 0.01, a, 2.1)}Z`,
    )
  }
  return [spokes.join(''), 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z']
})()
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="shrink-0">
    <path
      v-for="(d, i) in props.glyph === 'cog' ? STAR : SKULL"
      :key="i"
      :d="d"
      fill="currentColor"
      fill-rule="evenodd"
    />
  </svg>
</template>
