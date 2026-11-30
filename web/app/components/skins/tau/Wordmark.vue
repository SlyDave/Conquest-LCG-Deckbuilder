<script setup lang="ts">
/**
 * T'au skin wordmark: CONQUEST on a smooth, rounded armour plate in off-white with a raked
 * ochre sept panel carrying a rising-sun roundel, fine panel lines and blue sensor lenses.
 * Hand-drawn for this site (no Games Workshop marks). Rendered inside AppWordmark, which
 * carries the accessible name.
 */
import Glyph from './Glyph.vue'

const props = withDefaults(
  defineProps<{ size?: 'sm' | 'md' | 'lg' | 'xl'; subtitle?: boolean }>(),
  { size: 'md', subtitle: true },
)

const uid = useId()
const id = (name: string) => `tau-${name}-${uid}`

const heights = {
  sm: 'h-11',
  md: 'h-20',
  lg: 'h-32 sm:h-40',
  xl: 'h-32 sm:h-52 lg:h-60',
}
</script>

<template>
  <svg
    :viewBox="props.subtitle ? '0 0 520 146' : '0 0 520 124'"
    class="tau-wordmark block w-auto overflow-visible"
    :class="heights[props.size]"
    focusable="false"
  >
    <defs>
      <linearGradient :id="id('plate')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fbf8f1" />
        <stop offset=".55" stop-color="#e2dccd" />
        <stop offset="1" stop-color="#bdb5a2" />
      </linearGradient>
      <linearGradient :id="id('ochre')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--color-ultramarine-400)" />
        <stop offset="1" style="stop-color: var(--color-ultramarine-700)" />
      </linearGradient>
      <radialGradient :id="id('lens')" cx="40%" cy="35%" r="65%">
        <stop offset="0" stop-color="#ecfbff" />
        <stop offset=".4" style="stop-color: var(--color-plasma-300)" />
        <stop offset="1" stop-color="#0b3550" />
      </radialGradient>
      <clipPath :id="id('clip')">
        <rect x="10" y="14" width="500" height="96" rx="30" />
      </clipPath>
    </defs>

    <!-- under-suit shadow and the main plate -->
    <rect x="10" y="18" width="500" height="96" rx="30" fill="#000" opacity=".35" />
    <rect x="10" y="14" width="500" height="96" rx="30" :fill="`url(#${id('plate')})`" />
    <g :clip-path="`url(#${id('clip')})`">
      <!-- raked sept panel -->
      <path d="M0 0H132L102 124H0Z" :fill="`url(#${id('ochre')})`" />
      <path d="M132 0L102 124" stroke="#2d3033" stroke-width="3" />
      <path d="M140 0L110 124" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" />
      <!-- soft top sheen -->
      <rect x="0" y="14" width="520" height="22" fill="#fff" opacity=".28" />
      <!-- panel lines -->
      <path
        d="M128 96H470M470 96L486 82M150 28H420"
        fill="none"
        stroke="#3b3e40"
        stroke-opacity=".35"
        stroke-width="1.4"
        stroke-linecap="round"
      />
    </g>
    <rect
      x="10"
      y="14"
      width="500"
      height="96"
      rx="30"
      fill="none"
      stroke="#2d3033"
      stroke-width="3"
    />

    <!-- rising-sun roundel on the sept panel -->
    <Glyph glyph="cog" x="34" y="38" width="48" height="48" class="tau-wordmark__roundel" />

    <!-- sensor lenses -->
    <circle cx="488" cy="40" r="6.5" fill="#25282a" />
    <circle cx="488" cy="40" r="4.6" :fill="`url(#${id('lens')})`" />
    <circle cx="472" cy="40" r="3.4" fill="#25282a" />
    <circle cx="472" cy="40" r="2.2" :fill="`url(#${id('lens')})`" />

    <text
      x="300"
      y="80"
      textLength="330"
      lengthAdjust="spacingAndGlyphs"
      text-anchor="middle"
      font-size="40"
      class="tau-wordmark__letters"
    >
      CONQUEST
    </text>

    <g v-if="props.subtitle" class="tau-wordmark__sub">
      <rect x="168" y="118" width="184" height="26" rx="13" fill="#2a2d30" />
      <rect
        x="168"
        y="118"
        width="184"
        height="26"
        rx="13"
        fill="none"
        style="stroke: var(--color-ultramarine-500)"
        stroke-width="1.5"
      />
      <text
        x="260"
        y="136"
        textLength="146"
        lengthAdjust="spacingAndGlyphs"
        text-anchor="middle"
        font-size="12"
      >
        DECKBUILDER
      </text>
    </g>
  </svg>
</template>
