<script setup lang="ts">
/** Compact bevelled readout for one card statistic. */
export type StatKind = 'cost' | 'command' | 'attack' | 'health' | 'shield'

const props = withDefaults(
  defineProps<{ stat: StatKind; value: number | string | null; size?: 'sm' | 'md' }>(),
  {
    size: 'md',
  },
)

const META: Record<StatKind, { label: string; icon?: string; tone: string }> = {
  cost: { label: 'Cost', tone: 'text-gilt-300' },
  command: { label: 'Command', icon: 'i-fas-flag', tone: 'text-bone-200' },
  attack: { label: 'Attack', icon: 'i-fas-swords', tone: 'text-crimson-300' },
  health: { label: 'Hit points', icon: 'i-fas-heart', tone: 'text-cogitator-300' },
  shield: { label: 'Shield', icon: 'i-fas-shield', tone: 'text-plasma-300' },
}
const meta = computed(() => META[props.stat])
const display = computed(() =>
  props.value === null || props.value === undefined ? '–' : String(props.value),
)
</script>

<template>
  <span
    class="stat-pip bevel inline-flex items-center rounded-(--ui-radius) border border-black/50 font-mono leading-none"
    :class="props.size === 'sm' ? 'h-6 gap-1 px-1.5 text-sm' : 'h-8 gap-1.5 px-2 text-base'"
    :aria-label="`${meta.label}: ${props.value ?? 'none'}`"
    role="img"
  >
    <GameSymbol
      v-if="props.stat === 'cost'"
      name="resource"
      :class="[meta.tone, props.size === 'sm' ? 'size-3.5' : 'size-4']"
    />
    <UIcon
      v-else
      :name="meta.icon!"
      :class="[meta.tone, props.size === 'sm' ? 'size-3.5' : 'size-4']"
    />
    <span class="text-gunmetal-50 tabular-nums">{{ display }}</span>
  </span>
</template>

<style scoped>
.stat-pip {
  background: linear-gradient(180deg, #33383c, #1b1d1f);
}
</style>
