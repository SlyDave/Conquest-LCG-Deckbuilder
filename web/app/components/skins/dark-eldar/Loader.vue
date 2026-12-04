<script setup lang="ts">
import Glyph from './Glyph.vue'

/**
 * Dark Eldar skin loader: a razor ring turning (when motion is allowed) round a still
 * kabalite blade. ServoSkullLoader keeps the status role and label; this is decoration only.
 */
</script>

<template>
  <div class="de-loader relative" aria-hidden="true">
    <Glyph
      glyph="cog"
      class="de-loader__ring absolute inset-0 size-full motion-safe:animate-[spin_3.2s_linear_infinite]"
    />
    <Glyph glyph="skull" class="de-loader__blade absolute inset-[27%] size-[46%]" />
  </div>
</template>
