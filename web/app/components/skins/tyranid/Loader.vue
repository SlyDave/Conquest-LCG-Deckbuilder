<script setup lang="ts">
import Glyph from './Glyph.vue'

/**
 * Tyranid skin loader: a hive node turning slowly while its nucleus throbs (both only when
 * motion is allowed). ServoSkullLoader keeps the status role and label; decoration only.
 */
</script>

<template>
  <div class="tyr-loader relative" aria-hidden="true">
    <span class="tyr-loader__glow absolute inset-[18%] rounded-full motion-safe:animate-pulse" />
    <Glyph
      glyph="cog"
      class="tyr-loader__node absolute inset-0 size-full motion-safe:animate-[spin_4.5s_linear_infinite]"
    />
  </div>
</template>
