<script setup lang="ts">
import { SKULL } from '~/utils/glyphs'

/** Loading indicator: a hovering servo-skull sweeping a plasma scan beam. */
const props = withDefaults(defineProps<{ label?: string; size?: 'sm' | 'md' | 'lg' }>(), {
  label: 'Loading…',
  size: 'md',
})
const px = { sm: 'size-10', md: 'size-16', lg: 'size-24' }
// A faction skin may replace the drone artwork with a Loader part; label and status stay here.
const { part } = useSkin()
const skinned = part('Loader')
</script>

<template>
  <div role="status" aria-live="polite" class="inline-flex flex-col items-center gap-2">
    <component :is="skinned" v-if="skinned" :class="px[props.size]" />
    <div v-else class="relative motion-safe:animate-hover-bob" :class="px[props.size]">
      <svg viewBox="0 0 48 48" class="size-full overflow-visible" aria-hidden="true">
        <!-- scan beam -->
        <g class="origin-[28.6px_16.8px] motion-safe:animate-scan">
          <path d="M28.6 16.8 L50 8 L50 26 Z" fill="url(#servo-beam)" />
        </g>
        <defs>
          <linearGradient id="servo-beam" x1="0" x2="1">
            <stop offset="0" stop-color="#9fe8ff" stop-opacity=".7" />
            <stop offset="1" stop-color="#9fe8ff" stop-opacity="0" />
          </linearGradient>
        </defs>
        <!-- antigrav fins and cables -->
        <path
          d="M14 34 L8 40 M34 34 L40 40 M24 36 V44"
          stroke="currentColor"
          stroke-width="1.6"
          class="text-gunmetal-400"
        />
        <rect x="11" y="30" width="26" height="3.5" rx="1" class="fill-gilt-600" />
        <g transform="translate(7 1) scale(1.4)">
          <path :d="SKULL" fill-rule="evenodd" class="fill-bone-300" />
        </g>
        <!-- bionic eye -->
        <circle cx="28.6" cy="16.8" r="2.6" class="fill-plasma-300 motion-safe:animate-pulse" />
        <circle
          cx="28.7"
          cy="19.3"
          r="4"
          fill="none"
          stroke-width="1.2"
          class="stroke-gunmetal-500"
        />
      </svg>
    </div>
    <span class="font-mono text-xs uppercase tracking-[0.2em] text-muted">{{ props.label }}</span>
  </div>
</template>
