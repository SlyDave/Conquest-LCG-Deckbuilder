<script setup lang="ts">
/**
 * Our own original card frame, drawn as SVG: gunmetal plate, gilt trim, a faction colour band
 * and a parchment text box. Styling is inline (presentation attributes only) so the same SVG
 * can be serialised and rasterised for PNG export. Not a copy of any official card frame.
 */
import { SKULL, FACTION_GLYPHS, GAME_SYMBOLS, type Glyph } from '~/utils/glyphs'
import {
  BODY_FONT,
  DISPLAY_FONT,
  FACTION_HEX,
  MONO_FONT,
  TYPE_LABELS,
  artPlacement,
  canvasSize,
  defaultMeasure,
  layoutCardText,
  type CardDesign,
  type LaidText,
  type Measure,
} from '~/utils/card-creator'

const props = withDefaults(
  defineProps<{
    design: CardDesign
    /** Warlords only: which side to draw. */
    side?: 'hale' | 'bloodied'
    /** Enables dragging/zooming the artwork and the empty-art hint. */
    interactive?: boolean
    measure?: Measure
  }>(),
  { side: 'hale', interactive: false, measure: undefined },
)
const emit = defineEmits<{ pan: [dx: number, dy: number]; zoom: [factor: number] }>()

const svg = useTemplateRef<SVGSVGElement>('svg')
defineExpose({ svg })

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const id = (name: string) => `cc-${uid}-${name}`
const url = (name: string) => `url(#${id(name)})`

const d = computed(() => props.design)
const isPlanet = computed(() => d.value.type === 'planet')
const isWarlord = computed(() => d.value.type === 'warlord')
const bloodied = computed(() => isWarlord.value && props.side === 'bloodied')
const size = computed(() => canvasSize(d.value.type))
const colours = computed(() => FACTION_HEX[d.value.faction])
const measure = computed(() => props.measure ?? defaultMeasure)

const INK = '#1b1712'
const BONE = '#f0f0ea'
const GILT = '#bb9a68'
const GILT_DARK = '#725941'

// ---- Geometry -------------------------------------------------------------------------------
const CARD = {
  art: { x: 40, y: 150, width: 670, height: 470 },
  name: { x: 150, y: 42, width: 560, height: 88 },
  band: { y: 620, height: 62 },
  textBox: { x: 44, y: 696, width: 662, height: 244 },
  textPad: { x: 24, top: 16, bottom: 22 },
}
const PLANET = {
  art: { x: 30, y: 30, width: 990, height: 690 },
  name: { x: 250, y: 40, width: 550, height: 80 },
  textBox: { x: 220, y: 520, width: 800, height: 162 },
  textPad: { x: 22, top: 14, bottom: 14 },
}
const geo = computed(() => (isPlanet.value ? PLANET : CARD))

// ---- Text -----------------------------------------------------------------------------------
const rulesText = computed(() => (bloodied.value ? d.value.warlord.bloodiedText : d.value.text))
const laid = computed<LaidText>(() => {
  const g = geo.value
  return layoutCardText(
    {
      traits: isPlanet.value ? '' : d.value.traits,
      text: rulesText.value,
      flavour: bloodied.value ? '' : d.value.flavour,
    },
    {
      width: g.textBox.width - g.textPad.x * 2,
      height: g.textBox.height - g.textPad.top - g.textPad.bottom,
    },
    { maxSize: isPlanet.value ? 28 : 30, minSize: 15, measure: measure.value },
  )
})
const textOrigin = computed(() => ({
  x: geo.value.textBox.x + geo.value.textPad.x,
  y: geo.value.textBox.y + geo.value.textPad.top,
}))

const nameFont = computed(() => (isPlanet.value ? 44 : 42))
const nameMax = computed(() => geo.value.name.width - (d.value.unique ? 90 : 50))
const nameWidth = computed(() =>
  measure.value(d.value.name || ' ', nameFont.value, { family: DISPLAY_FONT }),
)
const nameCentre = computed(
  () => geo.value.name.x + geo.value.name.width / 2 + (d.value.unique ? 16 : 0),
)

const typeLine = computed(() => {
  if (isWarlord.value) return bloodied.value ? 'Warlord · Bloodied' : 'Warlord'
  if (d.value.type === 'army') return 'Army unit'
  return TYPE_LABELS[d.value.type]
})
const loyaltyLabel = computed(() =>
  d.value.loyalty === 'common' ? null : d.value.loyalty === 'loyal' ? 'Loyal' : 'Signature',
)
/** Width of the parchment strip behind the loyalty label. */
const loyaltyStrip = computed(() => (loyaltyLabel.value?.length ?? 0) * 14 + 16)

// ---- Stats ----------------------------------------------------------------------------------
const showCost = computed(() => !isWarlord.value && !isPlanet.value)
const showUnitStats = computed(() => d.value.type === 'army' || isWarlord.value)
const attack = computed(() => (bloodied.value ? d.value.warlord.bloodiedAttack : d.value.attack))
const health = computed(() => (bloodied.value ? d.value.warlord.bloodiedHealth : d.value.health))
const fmt = (v: number | null) => (v === null ? '–' : String(v))
const commandIcons = computed(() =>
  d.value.type === 'army' ? Array.from({ length: d.value.command }, (_, i) => i) : [],
)
const shieldIcons = computed(() =>
  isWarlord.value || isPlanet.value ? [] : Array.from({ length: d.value.shields }, (_, i) => i),
)

function hexPoints(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')
}
const SHIELD_PATH = 'M0 0h34v18c0 11-8 18-17 22C8 36 0 29 0 18Z'

// ---- Art ------------------------------------------------------------------------------------
const art = computed(() => artPlacement(d.value.art, geo.value.art))
const factionGlyph = computed<Glyph>(() => FACTION_GLYPHS[d.value.faction])
const planetIcons = computed(() =>
  (['material', 'strongpoint', 'technology'] as const).filter((k) => d.value.planet[k]),
)

let drag: { x: number; y: number; pointer: number } | null = null
function unitsPerPixel() {
  const ctm = svg.value?.getScreenCTM?.()
  return ctm && ctm.a ? 1 / ctm.a : 1
}
function onPointerDown(event: PointerEvent) {
  if (!props.interactive || !d.value.art.src) return
  drag = { x: event.clientX, y: event.clientY, pointer: event.pointerId }
  ;(event.currentTarget as Element).setPointerCapture?.(event.pointerId)
}
function onPointerMove(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointer) return
  const k = unitsPerPixel()
  emit('pan', (event.clientX - drag.x) * k, (event.clientY - drag.y) * k)
  drag.x = event.clientX
  drag.y = event.clientY
}
function onPointerUp() {
  drag = null
}
function onWheel(event: WheelEvent) {
  if (!props.interactive || !d.value.art.src) return
  event.preventDefault()
  emit('zoom', event.deltaY < 0 ? 1.08 : 1 / 1.08)
}
function onKey(event: KeyboardEvent) {
  if (!props.interactive || !d.value.art.src) return
  const step = event.shiftKey ? 40 : 10
  const moves: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step],
  }
  const move = moves[event.key]
  if (move) {
    event.preventDefault()
    emit('pan', move[0], move[1])
  } else if (event.key === '+' || event.key === '=') {
    emit('zoom', 1.1)
  } else if (event.key === '-') {
    emit('zoom', 1 / 1.1)
  }
}
</script>

<template>
  <svg
    ref="svg"
    xmlns="http://www.w3.org/2000/svg"
    :viewBox="`0 0 ${size.width} ${size.height}`"
    :width="size.width"
    :height="size.height"
    role="img"
    :aria-label="`Custom card preview: ${d.name || 'untitled'}`"
    data-testid="card-frame"
    :data-type="d.type"
    :data-side="bloodied ? 'bloodied' : 'hale'"
  >
    <defs>
      <linearGradient :id="id('metal')" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stop-color="#3d4245" />
        <stop offset="0.45" stop-color="#25292c" />
        <stop offset="1" stop-color="#131416" />
      </linearGradient>
      <linearGradient :id="id('gilt')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f1e8d6" />
        <stop offset="0.35" stop-color="#cfb383" />
        <stop offset="0.7" stop-color="#a57f53" />
        <stop offset="1" stop-color="#5a4533" />
      </linearGradient>
      <linearGradient :id="id('parchment')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f2ecd8" />
        <stop offset="1" stop-color="#d9cba5" />
      </linearGradient>
      <linearGradient :id="id('band-shine')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.28" />
        <stop offset="0.5" stop-color="#ffffff" stop-opacity="0" />
        <stop offset="1" stop-color="#000000" stop-opacity="0.35" />
      </linearGradient>
      <linearGradient :id="id('art-empty')" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" :stop-color="colours.band" stop-opacity="0.55" />
        <stop offset="1" stop-color="#0b0b0c" />
      </linearGradient>
      <radialGradient :id="id('hex')" cx="0.4" cy="0.35" r="0.8">
        <stop offset="0" stop-color="#3d3f40" />
        <stop offset="1" stop-color="#0b0b0c" />
      </radialGradient>
      <linearGradient :id="id('atk')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#c53030" />
        <stop offset="1" stop-color="#5f1919" />
      </linearGradient>
      <linearGradient :id="id('hp')" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#22bb5a" />
        <stop offset="1" stop-color="#134d2d" />
      </linearGradient>
      <pattern
        :id="id('scan')"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="6" height="6" fill="none" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="#ffffff" stroke-opacity="0.04" stroke-width="2" />
      </pattern>
      <clipPath :id="id('art-clip')">
        <rect
          :x="geo.art.x"
          :y="geo.art.y"
          :width="geo.art.width"
          :height="geo.art.height"
          :rx="isPlanet ? 18 : 6"
        />
      </clipPath>
    </defs>

    <!-- Frame -->
    <rect :width="size.width" :height="size.height" rx="36" fill="#0b0b0c" />
    <rect
      x="12"
      y="12"
      :width="size.width - 24"
      :height="size.height - 24"
      rx="26"
      :fill="url('metal')"
      :stroke="GILT_DARK"
      stroke-width="2"
    />
    <rect
      x="12"
      y="12"
      :width="size.width - 24"
      :height="size.height - 24"
      rx="26"
      :fill="url('scan')"
    />
    <rect
      x="22"
      y="22"
      :width="size.width - 44"
      :height="size.height - 44"
      rx="20"
      fill="none"
      :stroke="GILT"
      stroke-width="2"
      stroke-opacity="0.8"
    />

    <!-- Artwork -->
    <g :clip-path="url('art-clip')">
      <rect
        :x="geo.art.x"
        :y="geo.art.y"
        :width="geo.art.width"
        :height="geo.art.height"
        :fill="url('art-empty')"
      />
      <g
        v-if="!art"
        :transform="`translate(${geo.art.x + geo.art.width / 2 - 120} ${geo.art.y + geo.art.height / 2 - 140}) scale(10)`"
        opacity="0.18"
      >
        <path
          v-for="(p, i) in factionGlyph.fill ?? []"
          :key="`gf${i}`"
          :d="p"
          :fill="BONE"
          fill-rule="evenodd"
        />
        <path
          v-for="(p, i) in factionGlyph.stroke ?? []"
          :key="`gs${i}`"
          :d="p"
          fill="none"
          :stroke="BONE"
          stroke-width="2.2"
        />
      </g>
      <image
        v-if="art && d.art.src"
        :href="d.art.src"
        :x="art.x"
        :y="art.y"
        :width="art.width"
        :height="art.height"
        preserveAspectRatio="none"
        data-testid="card-art"
      />
      <rect
        v-if="bloodied"
        :x="geo.art.x"
        :y="geo.art.y"
        :width="geo.art.width"
        :height="geo.art.height"
        fill="#5f1919"
        fill-opacity="0.35"
      />
      <!-- Vignette -->
      <rect
        :x="geo.art.x"
        :y="geo.art.y + geo.art.height - 90"
        :width="geo.art.width"
        height="90"
        fill="#000000"
        fill-opacity="0.25"
      />
    </g>
    <rect
      :x="geo.art.x"
      :y="geo.art.y"
      :width="geo.art.width"
      :height="geo.art.height"
      :rx="isPlanet ? 18 : 6"
      fill="none"
      :stroke="GILT"
      stroke-width="3"
    />
    <text
      v-if="interactive && !d.art.src"
      :x="geo.art.x + geo.art.width / 2"
      :y="geo.art.y + geo.art.height / 2 + (isPlanet ? 0 : 120)"
      text-anchor="middle"
      :font-family="BODY_FONT"
      font-size="26"
      font-weight="600"
      letter-spacing="3"
      :fill="BONE"
      fill-opacity="0.7"
      data-export="omit"
    >
      UPLOAD ARTWORK
    </text>
    <g
      v-if="bloodied"
      :transform="`translate(${geo.art.x + geo.art.width - 200} ${geo.art.y + geo.art.height - 70}) rotate(-8)`"
    >
      <rect
        x="-10"
        y="-38"
        width="200"
        height="54"
        fill="none"
        stroke="#e06464"
        stroke-width="4"
        rx="4"
      />
      <text
        x="90"
        y="2"
        text-anchor="middle"
        :font-family="DISPLAY_FONT"
        font-size="36"
        fill="#e06464"
        letter-spacing="3"
      >
        BLOODIED
      </text>
    </g>
    <!-- Drag surface for positioning the art -->
    <rect
      v-if="interactive"
      :x="geo.art.x"
      :y="geo.art.y"
      :width="geo.art.width"
      :height="geo.art.height"
      fill="transparent"
      :style="{ cursor: d.art.src ? 'grab' : 'default', touchAction: 'none' }"
      :tabindex="d.art.src ? 0 : -1"
      role="slider"
      aria-label="Artwork position: drag, scroll or use the arrow keys; plus and minus zoom"
      :aria-valuenow="Math.round(d.art.zoom * 100)"
      aria-valuemin="100"
      aria-valuemax="800"
      data-export="omit"
      data-testid="art-drag"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @wheel="onWheel"
      @keydown="onKey"
    />

    <!-- Command icons (army units) -->
    <g v-for="i in commandIcons" :key="`cmd${i}`" :transform="`translate(52 ${180 + i * 52})`">
      <path d="M0 0h40v28L20 42 0 28Z" :fill="colours.band" stroke="#0b0b0c" stroke-width="3" />
      <path
        d="M0 0h40v28L20 42 0 28Z"
        :fill="url('band-shine')"
        :stroke="GILT"
        stroke-width="1.5"
      />
      <path d="M12 10h16l-8 14Z" :fill="colours.on" fill-opacity="0.85" />
    </g>

    <!-- Name bar -->
    <rect
      :x="geo.name.x"
      :y="geo.name.y"
      :width="geo.name.width"
      :height="geo.name.height"
      rx="8"
      :fill="url('gilt')"
      stroke="#241b14"
      stroke-width="3"
    />
    <rect
      :x="geo.name.x + 6"
      :y="geo.name.y + 6"
      :width="geo.name.width - 12"
      :height="geo.name.height - 12"
      rx="5"
      fill="none"
      stroke="#5a4533"
      stroke-opacity="0.6"
      stroke-width="1.5"
    />
    <path
      v-if="d.unique"
      :transform="`translate(${geo.name.x + 34} ${geo.name.y + geo.name.height / 2})`"
      d="M0 -16L6 -6 16 0 6 6 0 16-6 6-16 0-6-6Z"
      :fill="INK"
      data-testid="unique-marker"
    >
      <title>Unique</title>
    </path>
    <text
      :x="nameCentre"
      :y="geo.name.y + geo.name.height / 2 + nameFont * 0.36"
      text-anchor="middle"
      :font-family="DISPLAY_FONT"
      :font-size="nameFont"
      :fill="INK"
      :textLength="nameWidth > nameMax ? nameMax : undefined"
      :lengthAdjust="nameWidth > nameMax ? 'spacingAndGlyphs' : undefined"
      data-testid="card-name"
    >
      {{ d.name }}
    </text>

    <!-- Cost (non-warlords) -->
    <g v-if="showCost" data-testid="card-cost">
      <polygon :points="hexPoints(86, 86, 62)" fill="#0b0b0c" />
      <polygon :points="hexPoints(86, 86, 56)" :fill="url('hex')" :stroke="GILT" stroke-width="4" />
      <polygon
        :points="hexPoints(86, 86, 44)"
        fill="none"
        :stroke="GILT"
        stroke-opacity="0.5"
        stroke-width="1.5"
      />
      <text
        x="86"
        y="108"
        text-anchor="middle"
        :font-family="DISPLAY_FONT"
        font-size="62"
        :fill="BONE"
      >
        {{ fmt(d.cost) }}
      </text>
    </g>

    <!-- Warlord: starting resources and hand -->
    <g v-if="isWarlord" data-testid="warlord-start">
      <polygon :points="hexPoints(86, 86, 62)" fill="#0b0b0c" />
      <polygon :points="hexPoints(86, 86, 56)" :fill="url('hex')" :stroke="GILT" stroke-width="4" />
      <text
        x="86"
        y="104"
        text-anchor="middle"
        :font-family="DISPLAY_FONT"
        font-size="52"
        :fill="BONE"
      >
        {{ fmt(d.warlord.startingResources) }}
      </text>
      <title>Starting resources</title>
      <g transform="translate(58 158)">
        <rect width="56" height="74" rx="6" fill="#0b0b0c" />
        <rect
          x="3"
          y="3"
          width="50"
          height="68"
          rx="5"
          :fill="url('hex')"
          :stroke="GILT"
          stroke-width="3"
        />
        <text
          x="28"
          y="52"
          text-anchor="middle"
          :font-family="DISPLAY_FONT"
          font-size="38"
          :fill="BONE"
        >
          {{ fmt(d.warlord.startingHand) }}
        </text>
        <title>Starting hand</title>
      </g>
    </g>

    <!-- Faction band (not on planets) -->
    <g v-if="!isPlanet">
      <rect
        x="22"
        :y="CARD.band.y"
        :width="size.width - 44"
        :height="CARD.band.height"
        :fill="colours.band"
      />
      <rect
        x="22"
        :y="CARD.band.y"
        :width="size.width - 44"
        :height="CARD.band.height"
        :fill="url('band-shine')"
      />
      <line
        x1="22"
        :y1="CARD.band.y"
        :x2="size.width - 22"
        :y2="CARD.band.y"
        :stroke="GILT"
        stroke-width="2"
      />
      <line
        x1="22"
        :y1="CARD.band.y + CARD.band.height"
        :x2="size.width - 22"
        :y2="CARD.band.y + CARD.band.height"
        :stroke="GILT"
        stroke-width="2"
      />
      <circle
        cx="88"
        :cy="CARD.band.y + 31"
        r="46"
        fill="#131416"
        :stroke="GILT"
        stroke-width="4"
      />
      <svg x="58" :y="CARD.band.y + 1" width="60" height="60" viewBox="0 0 24 24">
        <path
          v-for="(p, i) in factionGlyph.fill ?? []"
          :key="`bf${i}`"
          :d="p"
          :fill="colours.band === '#72726d' ? '#bfc1c0' : colours.band"
          fill-rule="evenodd"
        />
        <path
          v-for="(p, i) in factionGlyph.stroke ?? []"
          :key="`bs${i}`"
          :d="p"
          fill="none"
          :stroke="colours.band === '#72726d' ? '#bfc1c0' : colours.band"
          stroke-width="2.2"
        />
      </svg>
      <text
        :x="loyaltyLabel ? 340 - loyaltyStrip / 4 : 400"
        :y="CARD.band.y + 42"
        text-anchor="middle"
        :font-family="BODY_FONT"
        font-weight="700"
        font-size="30"
        letter-spacing="5"
        :fill="colours.on"
        data-testid="card-type-line"
      >
        {{ typeLine.toUpperCase() }}
      </text>
      <g
        v-if="loyaltyLabel"
        :transform="`translate(${size.width - 70} ${CARD.band.y + 31})`"
        data-testid="card-loyalty"
      >
        <path
          :d="`M-20 -17H${-34 - loyaltyStrip}l10 17-10 17H-20Z`"
          fill="#e6dcbf"
          stroke="#5a4533"
          stroke-width="1.5"
        />
        <text
          :x="-27 - loyaltyStrip / 2"
          y="7"
          text-anchor="middle"
          :font-family="BODY_FONT"
          font-weight="700"
          font-size="18"
          letter-spacing="2"
          fill="#2a1f12"
        >
          {{ loyaltyLabel.toUpperCase() }}
        </text>
        <circle r="30" fill="#9b1f1f" stroke="#4a0a0a" stroke-width="3" />
        <circle r="22" fill="none" stroke="#3a0606" stroke-opacity="0.6" stroke-width="1.5" />
        <path
          :d="SKULL"
          fill="#f3c9b8"
          fill-opacity="0.85"
          fill-rule="evenodd"
          transform="translate(-14 -14) scale(1.15)"
        />
      </g>
    </g>

    <!-- Planet: rewards and type icons -->
    <g v-if="isPlanet" data-testid="planet-rewards">
      <rect
        x="44"
        y="140"
        width="150"
        height="310"
        rx="10"
        fill="#0b0b0c"
        fill-opacity="0.78"
        :stroke="GILT"
        stroke-width="2"
      />
      <text
        x="119"
        y="176"
        text-anchor="middle"
        :font-family="BODY_FONT"
        font-weight="700"
        font-size="17"
        letter-spacing="3"
        :fill="GILT"
      >
        REWARDS
      </text>
      <g transform="translate(91 196)">
        <rect width="56" height="74" rx="6" :fill="url('hex')" :stroke="GILT" stroke-width="3" />
        <text
          x="28"
          y="52"
          text-anchor="middle"
          :font-family="DISPLAY_FONT"
          font-size="40"
          :fill="BONE"
        >
          {{ fmt(d.planet.cards) }}
        </text>
      </g>
      <text
        x="119"
        y="292"
        text-anchor="middle"
        :font-family="BODY_FONT"
        font-size="16"
        fill="#bfc1c0"
      >
        cards
      </text>
      <polygon
        :points="hexPoints(119, 352, 38)"
        :fill="url('hex')"
        :stroke="GILT"
        stroke-width="3"
      />
      <text
        x="119"
        y="367"
        text-anchor="middle"
        :font-family="DISPLAY_FONT"
        font-size="40"
        :fill="BONE"
      >
        {{ fmt(d.planet.resources) }}
      </text>
      <text
        x="119"
        y="418"
        text-anchor="middle"
        :font-family="BODY_FONT"
        font-size="16"
        fill="#bfc1c0"
      >
        resources
      </text>
      <g
        v-for="(icon, i) in planetIcons"
        :key="icon"
        :transform="`translate(${52 + i * 86} 470)`"
        :data-icon="icon"
      >
        <circle
          cx="38"
          cy="38"
          r="38"
          fill="#0b0b0c"
          fill-opacity="0.8"
          :stroke="GILT"
          stroke-width="3"
        />
        <svg x="12" y="12" width="52" height="52" viewBox="0 0 24 24">
          <path
            v-for="(p, j) in GAME_SYMBOLS[icon].fill ?? []"
            :key="j"
            :d="p"
            :fill="GILT"
            fill-rule="evenodd"
          />
        </svg>
      </g>
    </g>

    <!-- Text box -->
    <rect
      :x="geo.textBox.x"
      :y="geo.textBox.y"
      :width="geo.textBox.width"
      :height="geo.textBox.height"
      rx="8"
      :fill="url('parchment')"
      :fill-opacity="isPlanet ? 0.92 : 1"
      :stroke="GILT_DARK"
      stroke-width="3"
    />
    <g
      :transform="`translate(${textOrigin.x} ${textOrigin.y})`"
      data-testid="card-text"
      :data-font-size="laid.fontSize"
    >
      <template v-for="(line, li) in laid.lines" :key="li">
        <template v-for="(run, ri) in line.runs" :key="`${li}-${ri}`">
          <svg
            v-if="run.kind === 'symbol' && run.symbol"
            :x="run.x"
            :y="line.y - laid.fontSize * 0.82"
            :width="laid.fontSize"
            :height="laid.fontSize"
            viewBox="0 0 24 24"
            :data-symbol="run.symbol"
          >
            <path
              v-for="(p, pi) in GAME_SYMBOLS[run.symbol].fill ?? []"
              :key="pi"
              :d="p"
              fill="#5a4533"
              fill-rule="evenodd"
            />
          </svg>
          <text
            v-else
            :x="run.x"
            :y="line.y"
            :font-family="BODY_FONT"
            :font-size="laid.fontSize"
            :font-weight="run.bold ? 700 : 400"
            :font-style="run.italic ? 'italic' : 'normal'"
            :fill="INK"
            :data-kind="run.kind"
          >
            {{ run.text }}
          </text>
        </template>
      </template>
    </g>

    <!-- Shields -->
    <g
      v-if="shieldIcons.length"
      data-testid="card-shields"
      :transform="`translate(${size.width / 2 - (shieldIcons.length * 42 - 8) / 2} 944)`"
    >
      <g v-for="i in shieldIcons" :key="`sh${i}`" :transform="`translate(${i * 42} 0)`">
        <path :d="SHIELD_PATH" fill="#0b0b0c" transform="translate(2 2)" />
        <path :d="SHIELD_PATH" :fill="url('gilt')" stroke="#241b14" stroke-width="2" />
      </g>
    </g>

    <!-- Attack and hit points -->
    <g v-if="showUnitStats" data-testid="card-attack">
      <path d="M34 932h124v62l-62 36-62-36Z" fill="#0b0b0c" />
      <path d="M38 936h116v56l-58 33-58-33Z" :fill="url('atk')" :stroke="GILT" stroke-width="3" />
      <text
        x="96"
        y="958"
        text-anchor="middle"
        :font-family="MONO_FONT"
        font-size="18"
        fill="#fbe1e1"
        letter-spacing="2"
      >
        ATK
      </text>
      <text
        x="96"
        y="1006"
        text-anchor="middle"
        :font-family="DISPLAY_FONT"
        font-size="48"
        :fill="BONE"
      >
        {{ fmt(attack) }}
      </text>
    </g>
    <g v-if="showUnitStats" data-testid="card-health">
      <path :d="`M${size.width - 158} 932h124v62l-62 36-62-36Z`" fill="#0b0b0c" />
      <path
        :d="`M${size.width - 154} 936h116v56l-58 33-58-33Z`"
        :fill="url('hp')"
        :stroke="GILT"
        stroke-width="3"
      />
      <text
        :x="size.width - 96"
        y="958"
        text-anchor="middle"
        :font-family="MONO_FONT"
        font-size="18"
        fill="#d8fbe2"
        letter-spacing="2"
      >
        HP
      </text>
      <text
        :x="size.width - 96"
        y="1006"
        text-anchor="middle"
        :font-family="DISPLAY_FONT"
        font-size="48"
        :fill="BONE"
      >
        {{ fmt(health) }}
      </text>
    </g>

    <!-- Footer -->
    <text
      v-if="d.illustrator"
      :x="size.width / 2"
      :y="size.height - (isPlanet ? 50 : 48)"
      text-anchor="middle"
      :font-family="MONO_FONT"
      font-size="17"
      fill="#bfc1c0"
      data-testid="card-illustrator"
    >
      Illus. {{ d.illustrator }}
    </text>
    <text
      :x="size.width / 2"
      :y="size.height - (isPlanet ? 31 : 29)"
      text-anchor="middle"
      :font-family="BODY_FONT"
      font-size="16"
      font-style="italic"
      font-weight="600"
      fill="#cfb383"
      data-testid="card-disclaimer"
    >
      Custom card – not an official card
    </text>
  </svg>
</template>
