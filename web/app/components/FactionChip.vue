<script setup lang="ts">
import { FACTIONS, type FactionSlug } from '~/utils/factions'

/** Faction colour chip with our own glyph; shows the name unless `iconOnly`. */
const props = withDefaults(
  defineProps<{ faction: FactionSlug; size?: 'sm' | 'md' | 'lg'; iconOnly?: boolean }>(),
  { size: 'md', iconOnly: false },
)
const meta = computed(() => FACTIONS[props.faction])
const sizes = {
  sm: { root: 'h-6 text-[0.68rem] gap-1.5 pe-2', glyph: 'size-6 p-1' },
  md: { root: 'h-7 text-xs gap-2 pe-2.5', glyph: 'size-7 p-1.25' },
  lg: { root: 'h-9 text-sm gap-2.5 pe-3', glyph: 'size-9 p-1.5' },
}
</script>

<template>
  <span
    class="faction-chip bevel inline-flex items-center overflow-hidden rounded-(--ui-radius) border border-black/40 font-semibold uppercase tracking-[0.12em] whitespace-nowrap"
    :class="[sizes[props.size].root, props.iconOnly ? 'pe-0' : '']"
    :style="{ '--faction': meta.color, color: meta.onColor }"
    :data-faction="meta.slug"
    :title="props.iconOnly ? meta.name : undefined"
  >
    <span class="faction-chip__glyph grid place-items-center" :class="sizes[props.size].glyph">
      <FactionGlyph :faction="props.faction" :decorative="!props.iconOnly" class="size-full" />
    </span>
    <span v-if="!props.iconOnly">{{ meta.name }}</span>
  </span>
</template>

<style scoped>
.faction-chip {
  background:
    linear-gradient(180deg, rgb(255 255 255 / 0.16), transparent 55%, rgb(0 0 0 / 0.2)),
    var(--faction);
}
.faction-chip__glyph {
  background: rgb(0 0 0 / 0.22);
  box-shadow: inset -1px 0 0 rgb(0 0 0 / 0.3);
}
</style>
