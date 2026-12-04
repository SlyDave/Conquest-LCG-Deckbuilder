<script setup lang="ts">
/**
 * Eldar skin plate furniture: a spirit stone set in the top-left corner and a sweep of
 * wraithbone filigree curling into the bottom-right one (CSS in skins/eldar.css). Behind the
 * content, decorative only.
 */
</script>

<template>
  <span class="eldar-plate" aria-hidden="true">
    <span class="eldar-plate__stone" />
    <svg class="eldar-plate__sweep" viewBox="0 0 120 60">
      <path
        d="M120 2C112 34 86 52 40 56C66 48 92 36 104 6C100 26 84 40 62 46C88 44 112 28 120 2Z"
      />
      <path d="M40 56C30 57 18 55 8 50C18 52 28 52 38 50Z" />
      <circle cx="9" cy="47" r="2.2" />
    </svg>
  </span>
</template>
