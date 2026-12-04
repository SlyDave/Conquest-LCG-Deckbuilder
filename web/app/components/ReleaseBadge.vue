<script setup lang="ts">
import { TOOLTIP_UI } from '~/utils/stat-help'
/**
 * Says whether a card or planet is official (Fantasy Flight Games) or unofficial, and whose:
 * "Official FFG" or "Unofficial · Apoka". `compact` gives a short tag for tiles.
 */
const props = withDefaults(
  defineProps<{
    cycle: { official: boolean; source: string | null }
    compact?: boolean
    size?: 'xs' | 'sm' | 'md'
    /** Inside a link: no tooltip, tab stop or spoken label (the link must say it instead). */
    inert?: boolean
  }>(),
  { compact: false, size: 'sm', inert: false },
)

const label = computed(() => {
  const { official, source } = props.cycle
  if (props.compact) return official ? 'FFG' : (source ?? 'Unofficial')
  return official ? 'Official FFG' : `Unofficial · ${source ?? 'community'}`
})
const description = computed(() =>
  props.cycle.official
    ? 'Official: published by Fantasy Flight Games.'
    : `Unofficial: fan-made by ${props.cycle.source ?? 'the community'}, not published by Fantasy Flight Games.`,
)
</script>

<template>
  <UBadge
    v-if="props.inert"
    aria-hidden="true"
    :color="props.cycle.official ? 'primary' : 'secondary'"
    :variant="props.cycle.official && !props.compact ? 'subtle' : 'solid'"
    :size="props.size"
    :label="label"
    class="release-badge font-semibold tracking-wider uppercase"
    :data-official="props.cycle.official ? 'true' : 'false'"
  />
  <UTooltip v-else :ui="TOOLTIP_UI" :text="description" :content="{ side: 'top' }">
    <UBadge
      :color="props.cycle.official ? 'primary' : 'secondary'"
      :variant="props.cycle.official && !props.compact ? 'subtle' : 'solid'"
      :size="props.size"
      :icon="props.cycle.official ? 'i-fas-circle-check' : undefined"
      :label="label"
      :aria-label="description"
      tabindex="0"
      class="release-badge font-semibold tracking-wider uppercase"
      :data-official="props.cycle.official ? 'true' : 'false'"
    />
  </UTooltip>
</template>

<style scoped>
/* A dark line inside a light one: whatever sits behind the tag, one of the two contrasts with it. */
.release-badge {
  box-shadow:
    0 0 0 1px #0b0b0c,
    0 0 0 2.5px #f4f1e6;
}
.release-badge:focus-visible {
  outline: 2px solid var(--color-plasma-300);
  outline-offset: 2px;
}
</style>
