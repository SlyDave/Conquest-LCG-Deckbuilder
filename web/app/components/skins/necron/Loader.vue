<script setup lang="ts">
import Glyph from './Glyph.vue'

/**
 * Necron skin loader: a ring of glyph segments turning (when motion is allowed) around a
 * living-metal mask. ServoSkullLoader keeps the status role and label; this is decoration only.
 */
const SEGMENTS = Array.from({ length: 8 }, (_, i) => i * 45)
</script>

<template>
  <div class="necron-loader relative" aria-hidden="true">
    <svg
      viewBox="0 0 48 48"
      class="necron-loader__ring absolute inset-0 size-full motion-safe:animate-[spin_4s_linear_infinite]"
    >
      <g v-for="a in SEGMENTS" :key="a" :transform="`rotate(${a} 24 24)`">
        <path d="M20.5 2.5H27.5L26 6H22Z" fill="currentColor" />
        <circle cx="24" cy="9" r=".9" fill="currentColor" opacity=".7" />
      </g>
      <circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width=".8" />
    </svg>
    <Glyph glyph="skull" class="necron-loader__mask absolute inset-[27%] size-[46%]" />
  </div>
</template>
