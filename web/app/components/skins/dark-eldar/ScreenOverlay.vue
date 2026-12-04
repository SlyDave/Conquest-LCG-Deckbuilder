<script setup lang="ts">
/**
 * Dark Eldar skin screen dressing, laid over CogitatorPanel: a torment display behind a
 * sliver of dark crystal. Faceted shards grow in from two corners, barbed brackets pin the
 * glass and, on screens that flicker, a rare shard of light cuts across it (CSS, off under
 * prefers-reduced-motion). Purely decorative.
 */
const props = withDefaults(defineProps<{ tone?: 'green' | 'cyan'; flicker?: boolean }>(), {
  tone: 'green',
  flicker: true,
})

// Each screen grows its crystal from a different pair of corners (stable on server and client).
const variant = (() => {
  const id = useId()
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h % 2
})()

/** Crystal shards in a 120 × 70 corner box, grown from the top-right corner. */
const SHARDS = [
  'M120 0L84 0L104 22Z',
  'M120 0L120 40L100 18Z',
  'M104 22L84 0L70 10L96 30Z',
  'M120 40L100 18L96 30L112 58Z',
  'M70 10L60 4L80 22Z',
]
const FACETS = 'M120 0L104 22M104 22L96 30M100 18L120 0M84 0L96 30'
/** A barbed bracket: a thin blade along two edges with a hook at the elbow. */
const BRACKET =
  'M2 34V8L8 2H34L30 5H9.5L5 9.5V30Z M8 2L2 -3L3.2 6Z M14 5L17 11L18 5Z M5 14L11 17L5 18Z'
</script>

<template>
  <div class="de-screen" :data-variant="variant" aria-hidden="true">
    <svg class="de-screen__crystal de-screen__crystal--a" viewBox="0 0 120 70">
      <path v-for="(d, i) in SHARDS" :key="i" :d="d" class="de-screen__shard" />
      <path :d="FACETS" class="de-screen__facet" fill="none" />
    </svg>
    <svg class="de-screen__crystal de-screen__crystal--b" viewBox="0 0 120 70">
      <path v-for="(d, i) in SHARDS.slice(0, 3)" :key="i" :d="d" class="de-screen__shard" />
      <path :d="FACETS" class="de-screen__facet" fill="none" />
    </svg>
    <svg class="de-screen__bracket de-screen__bracket--tl" viewBox="0 -4 36 40">
      <path :d="BRACKET" />
    </svg>
    <svg class="de-screen__bracket de-screen__bracket--br" viewBox="0 -4 36 40">
      <path :d="BRACKET" />
    </svg>
    <span v-if="props.flicker" class="de-screen__shardlight" :data-tone="props.tone" />
  </div>
</template>
