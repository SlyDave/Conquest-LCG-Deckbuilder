<script setup lang="ts">
import { TOOLTIP_UI } from '~/utils/stat-help'
/**
 * Explains an icon or statistic in a tooltip on hover and on keyboard focus. The wrapper is a
 * tab stop (unless `focusable` is false, e.g. inside a link) and carries the text for screen
 * readers too.
 */
const props = withDefaults(
  defineProps<{ text: string; focusable?: boolean; side?: 'top' | 'bottom' | 'left' | 'right' }>(),
  { focusable: true, side: 'top' },
)
</script>

<template>
  <UTooltip :text="props.text" :content="{ side: props.side }" :ui="TOOLTIP_UI">
    <span class="help-tip inline-flex" :tabindex="props.focusable ? 0 : undefined">
      <slot />
      <span v-if="props.focusable" class="sr-only">{{ props.text }}</span>
    </span>
  </UTooltip>
</template>

<style scoped>
.help-tip {
  cursor: help;
  border-radius: var(--ui-radius);
}
.help-tip:focus-visible {
  outline: 2px solid var(--color-plasma-300);
  outline-offset: 2px;
}
</style>
