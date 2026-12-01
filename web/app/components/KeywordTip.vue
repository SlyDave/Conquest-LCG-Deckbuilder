<script setup lang="ts">
import { keywordHelp } from '~/utils/keyword-glossary'
import { TOOLTIP_UI } from '~/utils/stat-help'

/**
 * Explains a keyword in a tooltip on hover and keyboard focus. The slot is the trigger: pass a
 * link (already focusable) with `focusable` false, or plain text and the wrapper becomes a tab
 * stop. Renders the slot alone when the keyword has no glossary entry.
 */
const props = withDefaults(
  defineProps<{ keyword: string; value?: number | null; focusable?: boolean }>(),
  { value: null, focusable: true },
)
const text = computed(() => keywordHelp(props.keyword, props.value))
</script>

<template>
  <UTooltip v-if="text" :text="text" :content="{ side: 'top' }" :ui="TOOLTIP_UI">
    <span v-if="props.focusable" class="glossary-tip" tabindex="0" :data-keyword="props.keyword"
      ><slot /><span class="sr-only"> ({{ text }})</span></span
    >
    <slot v-else />
  </UTooltip>
  <slot v-else />
</template>

<style scoped>
.glossary-tip {
  cursor: help;
  border-radius: var(--ui-radius);
  text-decoration: underline dotted color-mix(in oklab, currentColor 45%, transparent);
  text-underline-offset: 0.2em;
}
.glossary-tip:focus-visible {
  outline: 2px solid var(--color-plasma-300);
  outline-offset: 2px;
}
</style>
