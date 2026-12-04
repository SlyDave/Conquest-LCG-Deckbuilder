<script setup lang="ts">
import Glyph from './Glyph.vue'

/**
 * Ork skin loader: a rusty saw-toothed cog spinning (when motion is allowed) behind a tusked
 * skull. ServoSkullLoader keeps the status role and label; this is decoration only.
 */
</script>

<template>
  <div class="ork-loader relative" aria-hidden="true">
    <Glyph
      glyph="cog"
      class="ork-loader__cog absolute inset-0 size-full motion-safe:animate-[spin_2.6s_linear_infinite]"
    />
    <Glyph glyph="skull" class="ork-loader__skull absolute inset-[24%] size-[52%]" />
  </div>
</template>
