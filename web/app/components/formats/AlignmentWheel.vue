<script setup lang="ts">
import { ALIGNMENT_WHEEL, wheelNeighbours } from '#shared/rules/alliance'
import { FACTIONS, type FactionSlug } from '~/utils/factions'
import { FACTION_GLYPHS } from '~/utils/glyphs'

/**
 * The Alignment wheel: the seven factions in a ring. A deck may take one ally from the two
 * factions next to its warlord's. Hover, focus or select a faction to light up its allies.
 */
const props = withDefaults(defineProps<{ initial?: FactionSlug | null }>(), { initial: null })

const SIZE = 420
const C = SIZE / 2
const RING = 150
const NODE = 36
/** Room either side for the faction names. */
const PAD = 80
const hubId = `wheel-hub-${useId()}`

const hovered = ref<FactionSlug | null>(null)
const selected = ref<FactionSlug | null>(props.initial)
const active = computed(() => hovered.value ?? selected.value)
const allies = computed<FactionSlug[]>(() =>
  active.value ? (wheelNeighbours(active.value) as FactionSlug[]) : [],
)

const nodes = computed(() =>
  ALIGNMENT_WHEEL.map((slug, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / ALIGNMENT_WHEEL.length
    const x = C + RING * Math.cos(angle)
    const y = C + RING * Math.sin(angle)
    const lx = C + (RING + NODE + 22) * Math.cos(angle)
    const ly = C + (RING + NODE + 22) * Math.sin(angle)
    const state = active.value === slug ? 'active' : allies.value.includes(slug) ? 'ally' : 'idle'
    const [left, right] = wheelNeighbours(slug)
    return {
      slug,
      meta: FACTIONS[slug],
      x,
      y,
      lx,
      ly,
      anchor: Math.abs(lx - C) < 8 ? 'middle' : lx < C ? 'end' : 'start',
      state,
      label: `${FACTIONS[slug].name}: may ally with ${FACTIONS[left as FactionSlug].name} or ${FACTIONS[right as FactionSlug].name}`,
    }
  }),
)

const edges = computed(() =>
  nodes.value.map((n, i) => {
    const next = nodes.value[(i + 1) % nodes.value.length]!
    const lit =
      active.value !== null &&
      ((n.slug === active.value && next.state === 'ally') ||
        (next.slug === active.value && n.state === 'ally'))
    return { key: `${n.slug}-${next.slug}`, x1: n.x, y1: n.y, x2: next.x, y2: next.y, lit }
  }),
)

const PROMPT = 'Choose a faction to see which factions it may ally with.'
function describe(slug: FactionSlug | null): string {
  if (!slug) return PROMPT
  const [a, b] = wheelNeighbours(slug) as FactionSlug[]
  return `${FACTIONS[slug].name} may take ${FACTIONS[a!].name} or ${FACTIONS[b!].name} as its ally.`
}
const description = computed(() => describe(active.value))
/**
 * Every caption the wheel can show. They are laid in the same grid cell, invisibly, so the caption
 * is always as tall as the longest one at the current width and nothing below it moves.
 */
const captions = [PROMPT, ...ALIGNMENT_WHEEL.map((slug) => describe(slug as FactionSlug))]

function toggle(slug: FactionSlug) {
  selected.value = selected.value === slug ? null : slug
}
function onKey(event: KeyboardEvent, slug: FactionSlug) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    toggle(slug)
  }
}
</script>

<template>
  <figure class="alignment-wheel" data-testid="alignment-wheel">
    <svg
      :viewBox="`${-PAD} -30 ${SIZE + 2 * PAD} ${SIZE + 40}`"
      class="mx-auto block w-full max-w-[34rem] overflow-visible"
      role="group"
      aria-label="Alignment wheel"
    >
      <defs>
        <radialGradient :id="hubId" cx="50%" cy="40%" r="60%">
          <stop offset="0" stop-color="#3d3f40" />
          <stop offset="1" stop-color="#131416" />
        </radialGradient>
      </defs>
      <circle :cx="C" :cy="C" :r="RING" class="wheel-ring" />
      <circle :cx="C" :cy="C" :r="RING - 52" :fill="`url(#${hubId})`" class="wheel-hub" />
      <text :x="C" :y="C - 6" text-anchor="middle" class="wheel-hub-text">Alignment</text>
      <text :x="C" :y="C + 14" text-anchor="middle" class="wheel-hub-text">wheel</text>
      <line
        v-for="e in edges"
        :key="e.key"
        :x1="e.x1"
        :y1="e.y1"
        :x2="e.x2"
        :y2="e.y2"
        class="wheel-edge"
        :class="{ 'wheel-edge--lit': e.lit }"
        :data-lit="e.lit ? 'true' : 'false'"
      />
      <g
        v-for="n in nodes"
        :key="n.slug"
        class="wheel-node"
        :data-faction="n.slug"
        :data-state="n.state"
        role="button"
        tabindex="0"
        :aria-label="n.label"
        :aria-pressed="selected === n.slug ? 'true' : 'false'"
        @mouseenter="hovered = n.slug"
        @mouseleave="hovered = null"
        @focus="hovered = n.slug"
        @blur="hovered = null"
        @click="toggle(n.slug)"
        @keydown="onKey($event, n.slug)"
      >
        <circle :cx="n.x" :cy="n.y" :r="NODE + 6" class="wheel-halo" />
        <circle :cx="n.x" :cy="n.y" :r="NODE" :style="{ fill: n.meta.color }" class="wheel-disc" />
        <svg
          :x="n.x - 20"
          :y="n.y - 20"
          width="40"
          height="40"
          viewBox="0 0 24 24"
          :style="{ color: n.meta.onColor }"
          aria-hidden="true"
        >
          <path
            v-for="(d, i) in FACTION_GLYPHS[n.slug].fill ?? []"
            :key="`f${i}`"
            :d="d"
            fill="currentColor"
            fill-rule="evenodd"
          />
          <path
            v-for="(d, i) in FACTION_GLYPHS[n.slug].stroke ?? []"
            :key="`s${i}`"
            :d="d"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
          />
        </svg>
        <text
          :x="n.lx"
          :y="n.ly + 5"
          :text-anchor="n.anchor"
          class="wheel-label"
          aria-hidden="true"
        >
          {{ n.meta.name }}
        </text>
      </g>
    </svg>
    <figcaption class="wheel-caption mt-4 text-center text-toned">
      <span v-for="c in captions" :key="c" class="invisible" aria-hidden="true">{{ c }}</span>
      <span aria-live="polite" data-testid="wheel-caption">{{ description }}</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.wheel-caption {
  display: grid;
}
.wheel-caption > * {
  grid-area: 1 / 1;
}
.wheel-ring {
  fill: none;
  stroke: var(--rule);
  stroke-width: 2;
  stroke-dasharray: 2 6;
  opacity: 0.7;
}
.wheel-hub {
  stroke: var(--plate-edge);
  stroke-width: 1.5;
}
.wheel-hub-text {
  font-family: var(--font-display);
  font-size: 15px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  fill: var(--color-gilt-300);
}
.wheel-edge {
  stroke: var(--rule-soft);
  stroke-width: 3;
  transition:
    stroke 0.15s,
    stroke-width 0.15s;
}
.wheel-edge--lit {
  stroke: var(--color-plasma-300);
  stroke-width: 6;
  filter: drop-shadow(0 0 6px var(--glow));
}
html:not(.dark) .wheel-edge--lit {
  stroke: var(--color-ultramarine-600);
}
.wheel-node {
  cursor: pointer;
  outline: none;
}
.wheel-disc {
  stroke: rgb(0 0 0 / 0.55);
  stroke-width: 2;
  transition: opacity 0.15s;
}
.wheel-halo {
  fill: none;
  stroke: var(--plate-edge);
  stroke-width: 2;
  transition: stroke 0.15s;
}
.wheel-label {
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 15px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  fill: var(--ui-text-toned);
}
.wheel-node[data-state='active'] .wheel-halo {
  stroke: var(--color-gilt-300);
  stroke-width: 4;
}
.wheel-node[data-state='ally'] .wheel-halo {
  stroke: var(--color-plasma-300);
  stroke-width: 4;
}
html:not(.dark) .wheel-node[data-state='ally'] .wheel-halo {
  stroke: var(--color-ultramarine-600);
}
.alignment-wheel:has([data-state='active']) .wheel-node[data-state='idle'] .wheel-disc {
  opacity: 0.35;
}
.wheel-node[data-state='active'] .wheel-label,
.wheel-node[data-state='ally'] .wheel-label {
  fill: var(--ui-text-highlighted);
}
.wheel-node:focus-visible .wheel-halo {
  stroke: var(--color-plasma-300);
  stroke-width: 5;
  stroke-dasharray: 4 3;
}
</style>
