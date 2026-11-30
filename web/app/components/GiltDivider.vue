<script setup lang="ts">
import { SKULL, cogPath } from '~/utils/glyphs'

/** Tarnished-gold rule with an optional small skull or cog glyph in the middle. */
const props = withDefaults(defineProps<{ glyph?: 'skull' | 'cog' | 'none'; label?: string }>(), {
  glyph: 'skull',
  label: undefined,
})
const cog = cogPath()
</script>

<template>
  <div
    class="flex items-center gap-3 text-(--rule)"
    :role="props.label ? 'separator' : 'presentation'"
    :aria-label="props.label"
  >
    <span class="gilt-rule flex-1" />
    <template v-if="props.glyph !== 'none' || props.label">
      <span class="h-1.5 w-1.5 rotate-45 bg-current opacity-80" />
      <svg
        v-if="props.glyph !== 'none'"
        viewBox="0 0 24 24"
        class="size-5 drop-shadow-[0_1px_0_rgb(0_0_0/0.8)]"
        aria-hidden="true"
      >
        <path :d="props.glyph === 'skull' ? SKULL : cog" fill="currentColor" fill-rule="evenodd" />
      </svg>
      <span v-if="props.label" class="eyebrow !text-current">{{ props.label }}</span>
      <span class="h-1.5 w-1.5 rotate-45 bg-current opacity-80" />
    </template>
    <span class="gilt-rule flex-1" />
  </div>
</template>
