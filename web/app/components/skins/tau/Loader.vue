<script setup lang="ts">
import Glyph from './Glyph.vue'

/**
 * T'au skin loader: a gun drone holding station (a gentle bob when motion is allowed) inside a
 * turning targeting ring. ServoSkullLoader keeps the status role and label; this is decoration
 * only.
 */
</script>

<template>
  <div class="tau-loader relative" aria-hidden="true">
    <svg
      viewBox="0 0 48 48"
      class="tau-loader__ring absolute inset-0 size-full motion-safe:animate-[spin_3.2s_linear_infinite]"
    >
      <circle
        cx="24"
        cy="24"
        r="20"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-dasharray="22 9.4"
        stroke-linecap="round"
      />
      <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" stroke-opacity=".35" />
    </svg>
    <Glyph
      glyph="skull"
      class="tau-loader__drone absolute inset-[22%] size-[56%] motion-safe:animate-hover-bob"
    />
  </div>
</template>
