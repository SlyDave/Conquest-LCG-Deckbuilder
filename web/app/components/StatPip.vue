<script setup lang="ts">
import { STAT_HELP, TOOLTIP_UI } from '~/utils/stat-help'

/**
 * Bevelled readout for one card statistic, with a tooltip saying what it means (also on
 * keyboard focus). `lg` is a labelled tile for a card's main profile.
 */
export type StatKind = 'cost' | 'command' | 'attack' | 'health' | 'shield'

const props = withDefaults(
  defineProps<{
    stat: StatKind
    value: number | string | null
    size?: 'sm' | 'md' | 'lg'
    /** Overrides the explanation, e.g. for a warlord's bloodied side. */
    hint?: string
    /** Overrides the label, e.g. "Bloodied attack". */
    label?: string
  }>(),
  { size: 'md', hint: undefined, label: undefined },
)

const META: Record<StatKind, { label: string; icon?: string; tone: string }> = {
  cost: { label: 'Cost', tone: 'text-gilt-300' },
  command: { label: 'Command', icon: 'i-fas-flag', tone: 'text-bone-200' },
  attack: { label: 'Attack', icon: 'i-fas-swords', tone: 'text-crimson-300' },
  health: { label: 'Hit points', icon: 'i-fas-heart', tone: 'text-cogitator-300' },
  shield: { label: 'Shield', icon: 'i-fas-shield', tone: 'text-plasma-300' },
}
const meta = computed(() => META[props.stat])
const label = computed(() => props.label ?? meta.value.label)
const help = computed(() => props.hint ?? STAT_HELP[props.stat])
const display = computed(() =>
  props.value === null || props.value === undefined ? '–' : String(props.value),
)
const iconSize = computed(() =>
  props.size === 'sm' ? 'size-3.5' : props.size === 'lg' ? 'size-5' : 'size-4',
)
</script>

<template>
  <UTooltip :text="help" :content="{ side: 'top' }" :ui="TOOLTIP_UI">
    <span
      v-if="props.size === 'lg'"
      class="stat-pip stat-tile bevel inline-flex min-w-[4.75rem] flex-col items-center justify-center gap-1 rounded-(--ui-radius) border border-black/50 px-3 pt-2.5 pb-2 leading-none"
      :aria-label="`${label}: ${props.value ?? 'none'}. ${help}`"
      role="img"
      tabindex="0"
      :data-stat="props.stat"
    >
      <span class="flex items-center gap-2">
        <GameSymbol v-if="props.stat === 'cost'" name="resource" :class="[meta.tone, iconSize]" />
        <UIcon v-else :name="meta.icon!" :class="[meta.tone, iconSize]" />
        <span class="font-mono text-3xl text-gunmetal-50 tabular-nums">{{ display }}</span>
      </span>
      <span class="text-[0.65rem] font-semibold tracking-[0.14em] text-gunmetal-200 uppercase">{{
        label
      }}</span>
    </span>
    <span
      v-else
      class="stat-pip bevel inline-flex items-center rounded-(--ui-radius) border border-black/50 font-mono leading-none"
      :class="props.size === 'sm' ? 'h-6 gap-1 px-1.5 text-sm' : 'h-8 gap-1.5 px-2 text-base'"
      :aria-label="`${label}: ${props.value ?? 'none'}. ${help}`"
      role="img"
      tabindex="0"
      :data-stat="props.stat"
    >
      <GameSymbol v-if="props.stat === 'cost'" name="resource" :class="[meta.tone, iconSize]" />
      <UIcon v-else :name="meta.icon!" :class="[meta.tone, iconSize]" />
      <span class="text-gunmetal-50 tabular-nums">{{ display }}</span>
    </span>
  </UTooltip>
</template>

<style scoped>
.stat-pip {
  background: linear-gradient(180deg, #33383c, #1b1d1f);
  cursor: help;
}
.stat-pip:focus-visible {
  outline: 2px solid var(--color-plasma-300);
  outline-offset: 2px;
}
.stat-tile {
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.08),
    0 2px 6px rgb(0 0 0 / 0.45);
}
</style>
