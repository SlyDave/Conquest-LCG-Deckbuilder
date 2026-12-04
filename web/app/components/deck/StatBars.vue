<script setup lang="ts">
/**
 * A small single-measure bar chart in plain SVG: columns (cost curve) or horizontal bars
 * (breakdowns). Every bar is labelled with its category and value, so colour never carries
 * meaning alone; each bar has a tooltip and the figures are also in a visually hidden table.
 */
export interface StatBar {
  label: string
  value: number
  /** CSS colour; defaults to the theme's gilt. */
  color?: string
}

const props = withDefaults(
  defineProps<{
    bars: StatBar[]
    orientation?: 'columns' | 'rows'
    /** Accessible name of the chart. */
    title: string
    unit?: string
  }>(),
  { orientation: 'columns', unit: 'cards' },
)

const max = computed(() => Math.max(1, ...props.bars.map((b) => b.value)))
const total = computed(() => props.bars.reduce((s, b) => s + b.value, 0))

// Columns geometry (viewBox units).
const COL = { width: 560, height: 180, top: 20, bottom: 24, gap: 8 }
const colWidth = computed(() => {
  const n = Math.max(1, props.bars.length)
  return Math.min(56, (COL.width - COL.gap * (n - 1)) / n)
})
/** Centres the columns when they do not fill the width. */
const offset = computed(() => {
  const n = props.bars.length
  return Math.max(0, (COL.width - n * colWidth.value - (n - 1) * COL.gap) / 2)
})
function colHeight(v: number) {
  return ((COL.height - COL.top - COL.bottom) * v) / max.value
}

const hover = ref<number | null>(null)
function tip(b: StatBar) {
  const pct = total.value ? Math.round((b.value / total.value) * 100) : 0
  return `${b.label}: ${b.value} ${b.value === 1 ? props.unit.replace(/s$/, '') : props.unit} (${pct}%)`
}

/** A bar path with 3-unit rounded data ends, anchored to the baseline. */
function columnPath(x: number, w: number, h: number) {
  const base = COL.height - COL.bottom
  if (h <= 0) return ''
  const r = Math.min(4, w / 2, h)
  const y = base - h
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${base}Z`
}
</script>

<template>
  <figure class="stat-bars">
    <svg
      v-if="props.orientation === 'columns'"
      :viewBox="`0 0 ${COL.width} ${COL.height}`"
      class="w-full max-h-64 overflow-visible"
      role="img"
      :aria-label="props.title"
    >
      <line
        :x1="0"
        :x2="COL.width"
        :y1="COL.height - COL.bottom"
        :y2="COL.height - COL.bottom"
        class="axis"
      />
      <g
        v-for="(b, i) in props.bars"
        :key="b.label"
        @mouseenter="hover = i"
        @mouseleave="hover = null"
      >
        <title>{{ tip(b) }}</title>
        <rect
          :x="offset + i * (colWidth + COL.gap)"
          :y="0"
          :width="colWidth"
          :height="COL.height"
          fill="transparent"
        />
        <path
          :d="columnPath(offset + i * (colWidth + COL.gap), colWidth, colHeight(b.value))"
          :style="{ fill: b.color ?? 'var(--color-gilt-400)' }"
          :class="hover !== null && hover !== i ? 'opacity-50' : ''"
          class="transition-opacity"
        />
        <text
          v-if="b.value > 0"
          :x="offset + i * (colWidth + COL.gap) + colWidth / 2"
          :y="COL.height - COL.bottom - colHeight(b.value) - 5"
          text-anchor="middle"
          class="value"
        >
          {{ b.value }}
        </text>
        <text
          :x="offset + i * (colWidth + COL.gap) + colWidth / 2"
          :y="COL.height - 6"
          text-anchor="middle"
          class="label"
        >
          {{ b.label }}
        </text>
      </g>
    </svg>

    <ul v-else class="space-y-2" role="img" :aria-label="props.title">
      <li
        v-for="b in props.bars"
        :key="b.label"
        class="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm"
        :title="tip(b)"
      >
        <span class="truncate text-toned">{{ b.label }}</span>
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" class="h-3 w-full" aria-hidden="true">
          <rect x="0" y="0" width="100" height="10" rx="2" class="track" />
          <rect
            x="0"
            y="0"
            :width="Math.max(b.value > 0 ? 1.5 : 0, (b.value / max) * 100)"
            height="10"
            rx="2"
            :style="{ fill: b.color ?? 'var(--color-gilt-400)' }"
          />
        </svg>
        <span class="text-end font-mono text-highlighted tabular-nums">{{ b.value }}</span>
      </li>
    </ul>

    <table class="sr-only">
      <caption>
        {{
          props.title
        }}
      </caption>
      <tbody>
        <tr v-for="b in props.bars" :key="b.label">
          <th scope="row">{{ b.label }}</th>
          <td>{{ b.value }}</td>
        </tr>
      </tbody>
    </table>
  </figure>
</template>

<style scoped>
.axis {
  stroke: var(--rule-soft, rgb(255 255 255 / 0.15));
  stroke-width: 1;
}
.value {
  font-family: var(--font-mono);
  font-size: 13px;
  fill: var(--ui-text-highlighted);
}
.label {
  font-family: var(--font-mono);
  font-size: 13px;
  fill: var(--ui-text-muted);
}
.track {
  fill: color-mix(in srgb, var(--ui-text-muted) 15%, transparent);
}
</style>
