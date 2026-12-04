<script setup lang="ts">
import { SKULL, cogPath } from '~/utils/glyphs'

/**
 * Purity seal badge: a red wax seal with a parchment strip, used for statuses such as
 * "Loyal", "Signature" and "Valid deck". The label is real text, so it is read aloud.
 */
const props = withDefaults(
  defineProps<{ label: string; glyph?: 'skull' | 'cog'; size?: 'sm' | 'md' }>(),
  { glyph: 'skull', size: 'md' },
)

// Slightly irregular wax blob: a circle with a few deterministic bumps.
const wax = (() => {
  const pts: string[] = []
  const n = 36
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = 11 + 0.7 * Math.sin(a * 5 + 0.6) + 0.45 * Math.sin(a * 11 + 1.3)
    pts.push(`${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
})()
const glyphPath = props.glyph === 'skull' ? SKULL : cogPath(8, 10.5, 8, 3.4)
const gradId = `wax-${useId()}`
// A faction skin's Glyph part replaces the skull or cog stamped into the wax.
const { part } = useSkin()
const skinGlyph = part('Glyph')
</script>

<template>
  <span
    class="purity-seal inline-flex items-center"
    :class="props.size === 'sm' ? 'text-[0.62rem]' : 'text-xs'"
  >
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      class="relative z-10 shrink-0 drop-shadow-[0_2px_2px_rgb(0_0_0/0.6)]"
      :class="props.size === 'sm' ? 'size-6' : 'size-8'"
    >
      <defs>
        <radialGradient :id="gradId" cx="38%" cy="32%" r="75%">
          <stop offset="0" stop-color="#d9484a" />
          <stop offset=".45" stop-color="#9b1f1f" />
          <stop offset="1" stop-color="#4a0a0a" />
        </radialGradient>
      </defs>
      <path :d="wax" :fill="`url(#${gradId})`" />
      <circle
        cx="12"
        cy="12"
        r="7.6"
        fill="none"
        stroke="#3a0606"
        stroke-opacity=".55"
        stroke-width=".8"
      />
      <g
        v-if="skinGlyph"
        transform="translate(12 12) scale(.42) translate(-12 -12)"
        fill-opacity=".85"
        style="color: #f3c9b8"
      >
        <component :is="skinGlyph" :glyph="props.glyph" x="0" y="0" width="24" height="24" />
      </g>
      <path
        v-else
        :d="glyphPath"
        fill="#f3c9b8"
        fill-opacity=".85"
        fill-rule="evenodd"
        transform="translate(12 12) scale(.42) translate(-12 -12)"
      />
    </svg>
    <span
      class="seal-strip -ms-2 py-0.5 ps-3.5 pe-3 font-semibold uppercase tracking-[0.14em] text-[#2a1f12]"
      :class="props.size === 'sm' ? 'pe-2.5' : ''"
      >{{ props.label }}</span
    >
  </span>
</template>

<style scoped>
.seal-strip {
  background:
    repeating-linear-gradient(180deg, transparent 0 3px, rgb(120 90 50 / 0.08) 3px 4px),
    linear-gradient(180deg, #efe6cc, #d9cba5);
  clip-path: polygon(0 0, 100% 0, calc(100% - 6px) 50%, 100% 100%, 0 100%);
  box-shadow: inset 0 -1px 0 rgb(80 60 30 / 0.35);
  font-family: var(--font-sans);
  line-height: 1.4;
}
</style>
