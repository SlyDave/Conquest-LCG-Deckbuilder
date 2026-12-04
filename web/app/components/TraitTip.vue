<script setup lang="ts">
import { traitHelp, type TraitCounts } from '~/utils/keyword-glossary'
import { TOOLTIP_UI } from '~/utils/stat-help'

/**
 * Explains a trait in a tooltip on hover and keyboard focus: that it has no rules of its own,
 * how many cards share it and any well-known card that refers to it. The slot is the trigger;
 * see KeywordTip for `focusable`.
 */
const props = withDefaults(
  defineProps<{ trait: string; counts?: TraitCounts | null; focusable?: boolean }>(),
  { counts: null, focusable: true },
)
const text = computed(() => traitHelp(props.trait, props.counts?.get(props.trait) ?? {}))
</script>

<template>
  <UTooltip :text="text" :content="{ side: 'top' }" :ui="TOOLTIP_UI">
    <span v-if="props.focusable" class="glossary-tip" tabindex="0" :data-trait="props.trait"
      ><slot /><span class="sr-only"> ({{ text }})</span></span
    >
    <slot v-else />
  </UTooltip>
</template>

<style scoped>
.glossary-tip {
  cursor: help;
  border-radius: var(--ui-radius);
}
.glossary-tip:focus-visible {
  outline: 2px solid var(--color-plasma-300);
  outline-offset: 2px;
}
</style>
