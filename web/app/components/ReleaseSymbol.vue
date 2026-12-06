<script setup lang="ts">
import { RELEASE_SYMBOLS } from '~/utils/glyphs'

/**
 * A cycle's set symbol, as printed beside each card's number. Renders nothing for a cycle
 * without one. Decorative unless `label` is set (pass the cycle's name when the symbol stands
 * alone; leave it out when the name is printed next to it).
 */
const props = defineProps<{ cycle: string; label?: string }>()
const glyph = computed(() => RELEASE_SYMBOLS[props.cycle])
</script>

<template>
  <SvgGlyph
    v-if="glyph"
    :glyph="glyph"
    :label="props.label"
    class="release-symbol inline-block size-[1.1em] align-[-0.15em]"
    :data-cycle="props.cycle"
  />
</template>
