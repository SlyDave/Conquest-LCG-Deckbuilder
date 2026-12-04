<script setup lang="ts">
/** Small crimson marker for a card on the default ban list. */
const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
</script>

<template>
  <span
    class="bevel inline-flex items-center gap-1 rounded-(--ui-radius) border border-black/50 bg-crimson-700 font-semibold uppercase tracking-wider text-white"
    :class="props.compact ? 'px-1 py-0.5 text-[0.6rem]' : 'px-1.5 py-0.5 text-[0.65rem]'"
    title="On the ban list"
  >
    <UIcon name="i-fas-ban" class="size-3" aria-hidden="true" />
    <span :class="props.compact ? 'sr-only' : ''">Banned</span>
  </span>
</template>
