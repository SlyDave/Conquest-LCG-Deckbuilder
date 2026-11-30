<script setup lang="ts">
import Glyph from './Glyph.vue'

/**
 * Chaos skin loader: a brass eight-pointed star turning slowly round a smouldering warp-glow
 * (both only when motion is allowed). ServoSkullLoader keeps the status role and label.
 */
</script>

<template>
  <div class="chs-loader relative" aria-hidden="true">
    <span class="chs-loader__glow absolute inset-[22%] rounded-full motion-safe:animate-pulse" />
    <Glyph
      glyph="cog"
      class="chs-loader__star absolute inset-0 size-full motion-safe:animate-[spin_6s_linear_infinite]"
    />
  </div>
</template>
