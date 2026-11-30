<script setup lang="ts">
import { FACTION_NAMES, type Faction } from '#shared/domain'

/**
 * A user's decks by warlord faction: one stacked bar in faction colours with a 2px gap
 * between segments, and a legend with the counts (so colour is never the only cue).
 */
const props = defineProps<{ factions: { faction: Faction; count: number }[] }>()
const total = computed(() => props.factions.reduce((s, f) => s + f.count, 0))
const segments = computed(() =>
  props.factions
    .filter((f) => f.count > 0)
    .map((f) => ({
      ...f,
      name: FACTION_NAMES[f.faction],
      percent: total.value ? (f.count / total.value) * 100 : 0,
    })),
)
</script>

<template>
  <figure v-if="total > 0" data-testid="faction-bar">
    <div
      class="flex h-4 w-full gap-0.5 overflow-hidden rounded-(--ui-radius)"
      role="img"
      :aria-label="segments.map((s) => `${s.name}: ${s.count}`).join(', ')"
    >
      <span
        v-for="s in segments"
        :key="s.faction"
        class="h-full first:rounded-s-[3px] last:rounded-e-[3px]"
        :style="{ width: `${s.percent}%`, background: `var(--color-faction-${s.faction})` }"
        :title="`${s.name}: ${s.count} ${s.count === 1 ? 'deck' : 'decks'}`"
      />
    </div>
    <figcaption class="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
      <span v-for="s in segments" :key="s.faction" class="inline-flex items-center gap-1.5">
        <FactionGlyph
          :faction="s.faction"
          decorative
          class="size-3.5"
          :style="{ color: `var(--color-faction-${s.faction})` }"
        />
        <span class="text-toned">{{ s.name }}</span>
        <span class="font-mono text-highlighted">{{ s.count }}</span>
      </span>
    </figcaption>
  </figure>
  <p v-else class="text-sm text-muted">No decks yet.</p>
</template>
