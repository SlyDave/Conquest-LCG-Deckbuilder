<script setup lang="ts">
import { FACTION_GLYPHS } from '~/utils/glyphs'
import { FACTIONS, type FactionSlug } from '~/utils/factions'

const props = defineProps<{ faction: FactionSlug; decorative?: boolean }>()
</script>

<template>
  <SvgGlyph
    :glyph="FACTION_GLYPHS[props.faction]"
    :label="props.decorative ? undefined : FACTIONS[props.faction].name"
  />
</template>
