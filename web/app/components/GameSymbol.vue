<script setup lang="ts">
import { GAME_SYMBOLS, type GameSymbolName } from '~/utils/glyphs'

/** In-game symbols (resource, faith, planet types), redrawn as our own simple SVGs. */
const props = defineProps<{ name: GameSymbolName; label?: string }>()
</script>

<template>
  <SvgGlyph :glyph="GAME_SYMBOLS[props.name]" :label="props.label" />
</template>
