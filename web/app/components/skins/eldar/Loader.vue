<script setup lang="ts">
import Glyph from './Glyph.vue'

/**
 * Eldar skin loader: a path rune turning slowly (when motion is allowed) round a spirit stone
 * that glows softly. ServoSkullLoader keeps the status role and label; decoration only.
 */
</script>

<template>
  <div class="eldar-loader relative" aria-hidden="true">
    <Glyph
      glyph="cog"
      class="eldar-loader__rune absolute inset-0 size-full motion-safe:animate-[spin_4s_linear_infinite]"
    />
    <Glyph glyph="skull" class="eldar-loader__stone absolute inset-[30%] size-[40%]" />
  </div>
</template>
