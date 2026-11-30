<script setup lang="ts">
/**
 * Ork skin screen damage, laid over CogitatorPanel: a cracked corner from a lucky shot, a
 * smaller chip low down, a strip of tape holding the bezel together and, on screens that
 * flicker, a rare static bar (CSS, off under prefers-reduced-motion). Purely decorative.
 */
const props = withDefaults(defineProps<{ tone?: 'green' | 'cyan'; flicker?: boolean }>(), {
  tone: 'green',
  flicker: true,
})

// Cracks radiate from an impact point near the top-right corner (190, 10).
const CRACKS = [
  'M190 10 L176 22 L168 21 L150 38 L138 40 L120 58 L104 61',
  'M190 10 L184 30 L188 44 L180 62 L184 80 L176 100',
  'M190 10 L170 12 L156 6 L132 9 L118 4',
  'M190 10 L178 40 L160 56 L156 72 L140 88',
  'M168 21 L160 12',
  'M150 38 L146 52 L132 60',
  'M184 30 L196 44',
  'M180 62 L166 66',
]
const RING = 'M178 12 L180 20 L188 22 M172 6 L176 24 L186 30 L198 26'
// Each screen takes its knock in a different place (stable between server and client).
const variant = (() => {
  const id = useId()
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h % 3
})()
const CHIP = ['M8 70 L22 60 L30 62 L44 48', 'M8 70 L20 72 L34 80', 'M22 60 L24 50 L16 40']
</script>

<template>
  <div class="ork-screen" :data-variant="variant" aria-hidden="true">
    <svg class="ork-screen__crack ork-screen__crack--main" viewBox="0 0 200 110">
      <g fill="none" stroke-linejoin="bevel">
        <path
          v-for="(d, i) in [...CRACKS, RING]"
          :key="`s${i}`"
          :d="d"
          class="ork-screen__crack-shadow"
          transform="translate(.8 .8)"
        />
        <path
          v-for="(d, i) in [...CRACKS, RING]"
          :key="`c${i}`"
          :d="d"
          class="ork-screen__crack-line"
        />
      </g>
      <circle cx="190" cy="10" r="3.5" class="ork-screen__impact" />
    </svg>
    <svg class="ork-screen__crack ork-screen__crack--chip" viewBox="0 0 50 90">
      <g fill="none" stroke-linejoin="bevel">
        <path
          v-for="(d, i) in CHIP"
          :key="`s${i}`"
          :d="d"
          class="ork-screen__crack-shadow"
          transform="translate(.8 .8)"
        />
        <path v-for="(d, i) in CHIP" :key="`c${i}`" :d="d" class="ork-screen__crack-line" />
      </g>
    </svg>
    <span class="ork-screen__tape" />
    <span v-if="props.flicker" class="ork-screen__bar" :data-tone="props.tone" />
  </div>
</template>
