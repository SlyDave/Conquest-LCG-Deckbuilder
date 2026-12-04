<script setup lang="ts">
/**
 * Dark Eldar skin plate furniture: the plate's two cut corners get a bladed edge and a hooked
 * barb (CSS in skins/dark-eldar.css). Behind the content, decorative only.
 */
</script>

<template>
  <span class="de-plate" aria-hidden="true">
    <span class="de-plate__corner de-plate__corner--tr" />
    <span class="de-plate__corner de-plate__corner--bl" />
    <svg class="de-plate__barb de-plate__barb--tl" viewBox="0 0 40 12">
      <path d="M0 1H34L40 0L33 5L28 2.6H0Z" />
      <path d="M8 2.6L14 9L12 2.6Z" />
    </svg>
    <svg class="de-plate__barb de-plate__barb--br" viewBox="0 0 40 12">
      <path d="M0 1H34L40 0L33 5L28 2.6H0Z" />
      <path d="M8 2.6L14 9L12 2.6Z" />
    </svg>
  </span>
</template>
