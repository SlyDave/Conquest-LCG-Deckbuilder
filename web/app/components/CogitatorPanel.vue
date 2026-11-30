<script setup lang="ts">
/**
 * Cogitator readout: monospaced phosphor text on dark glass with scanlines, for stats.
 * Pass `rows` for a label/value table, or use the default slot.
 */
const props = withDefaults(
  defineProps<{
    title?: string
    tone?: 'green' | 'cyan'
    rows?: { label: string; value: string | number }[]
    flicker?: boolean
  }>(),
  { title: undefined, tone: 'green', rows: undefined, flicker: true },
)
// Faction skins restyle the glass via CSS (.cogitator, .cogitator__screen, data-flicker) and
// may lay decoration over it with a ScreenOverlay part (cracks, glyph frames). Pass
// flicker=false where the readout is read closely; skins then keep it still.
const { part } = useSkin()
const overlay = part('ScreenOverlay')
</script>

<template>
  <div
    class="cogitator p-4 text-sm"
    :data-tone="props.tone"
    :data-flicker="props.flicker ? 'true' : 'false'"
  >
    <component :is="overlay" v-if="overlay" :tone="props.tone" :flicker="props.flicker" />
    <div class="cogitator__screen" :class="props.flicker ? 'motion-safe:animate-flicker' : ''">
      <p
        v-if="props.title"
        class="mb-2 border-b border-current/30 pb-1.5 text-xs uppercase tracking-[0.2em]"
      >
        &gt; {{ props.title }}<span class="cursor" aria-hidden="true">_</span>
      </p>
      <dl v-if="props.rows" class="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1">
        <template v-for="row in props.rows" :key="row.label">
          <dt class="opacity-80">{{ row.label }}</dt>
          <dd class="text-end tabular-nums">{{ row.value }}</dd>
        </template>
      </dl>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.cursor {
  animation: blink 1.1s steps(1, end) infinite;
}
@keyframes blink {
  50% {
    opacity: 0;
  }
}
</style>
