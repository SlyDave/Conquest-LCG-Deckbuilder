<script setup lang="ts">
import {
  CardDesign as CardDesignSchema,
  artPlacement,
  canvasSize,
  defaultDesign,
  emptyArt,
  exampleDesign,
  fileStem,
  parseDesign,
  serializeDesign,
  type CardDesign,
} from '~/utils/card-creator'
import { blobToDataUrl, dataUrlToBlob, downloadBlob, exportPng } from '~/utils/card-export'

/**
 * Custom card creator. Runs entirely in the browser: artwork stays on this device (object
 * URLs), PNG export uses a canvas, and designs save to and load from JSON files.
 */
const STORAGE_KEY = 'conquest:card-creator:v1'
const ART_MAX_BYTES = 20 * 1024 * 1024

const design = ref<CardDesign>(defaultDesign())
const side = ref<'hale' | 'bloodied'>('hale')
const frame = useTemplateRef<{ svg: SVGSVGElement | null }>('frame')
const artInput = useTemplateRef<HTMLInputElement>('artInput')
const jsonInput = useTemplateRef<HTMLInputElement>('jsonInput')
const exporting = ref(false)
const fontsReady = ref(false)
const toast = useToast()

watch(
  () => design.value.type,
  (type) => {
    if (type !== 'warlord') side.value = 'hale'
    // Planets are landscape: re-centre the artwork for the new window.
    design.value.art.offsetX = 0
    design.value.art.offsetY = 0
  },
)

// ---- Local autosave (without artwork) ---------------------------------------------------------
onMounted(async () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = CardDesignSchema.safeParse(JSON.parse(saved))
      if (parsed.success) design.value = { ...parsed.data, art: emptyArt() }
    }
  } catch {
    // Private mode or corrupt data: start fresh.
  }
  // Text is measured with canvas; wait for our fonts so line breaks match the export.
  try {
    await Promise.all([
      document.fonts.load("400 30px 'Saira Variable'"),
      document.fonts.load("700 30px 'Saira Variable'"),
      document.fonts.load("400 42px 'Black Ops One'"),
      document.fonts.load("400 18px 'Share Tech Mono'"),
    ])
  } catch {
    // Fallback fonts still render.
  }
  fontsReady.value = true
})
watch(
  design,
  (value) => {
    if (!import.meta.client) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...value, art: emptyArt() }))
    } catch {
      // Storage full or unavailable.
    }
  },
  { deep: true },
)

// ---- Artwork ----------------------------------------------------------------------------------
function releaseArt() {
  if (design.value.art.src?.startsWith('blob:')) URL.revokeObjectURL(design.value.art.src)
}
onBeforeUnmount(releaseArt)

function loadImageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => reject(new Error('That image could not be read.'))
    img.src = src
  })
}

async function setArtFromBlob(blob: Blob, keep?: Partial<CardDesign['art']>) {
  const src = URL.createObjectURL(blob)
  try {
    const { width, height } = await loadImageSize(src)
    releaseArt()
    design.value.art = {
      ...emptyArt(),
      ...keep,
      src,
      naturalWidth: width,
      naturalHeight: height,
    }
  } catch (error) {
    URL.revokeObjectURL(src)
    throw error
  }
}

async function onArtFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (artInput.value) artInput.value.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    toast.add({ title: 'Choose an image file', color: 'error', icon: 'i-fas-circle-exclamation' })
    return
  }
  if (file.size > ART_MAX_BYTES) {
    toast.add({
      title: 'That image is too large',
      description: 'Please use an image under 20 MB.',
      color: 'error',
      icon: 'i-fas-circle-exclamation',
    })
    return
  }
  try {
    await setArtFromBlob(file)
  } catch {
    toast.add({ title: 'That image could not be read', color: 'error' })
  }
}

function removeArt() {
  releaseArt()
  design.value.art = emptyArt()
}

const artWindow = computed(() =>
  design.value.type === 'planet'
    ? { x: 30, y: 30, width: 990, height: 690 }
    : { x: 40, y: 150, width: 670, height: 470 },
)
function clampArt() {
  const placed = artPlacement(design.value.art, artWindow.value)
  if (placed) {
    design.value.art.offsetX = placed.offsetX
    design.value.art.offsetY = placed.offsetY
  }
}
function onPan(dx: number, dy: number) {
  design.value.art.offsetX += dx
  design.value.art.offsetY += dy
  clampArt()
}
function onZoom(factor: number) {
  design.value.art.zoom = Math.min(8, Math.max(1, design.value.art.zoom * factor))
  clampArt()
}
const zoomPercent = computed({
  get: () => Math.round(design.value.art.zoom * 100),
  set: (v: number) => {
    design.value.art.zoom = Math.min(8, Math.max(1, v / 100))
    clampArt()
  },
})
function resetArt() {
  design.value.art.zoom = 1
  design.value.art.offsetX = 0
  design.value.art.offsetY = 0
}

async function artDataUrl(): Promise<string | null> {
  const src = design.value.art.src
  if (!src) return null
  if (src.startsWith('data:')) return src
  return blobToDataUrl(await (await fetch(src)).blob())
}

// ---- Export, save and load ----------------------------------------------------------------
const stem = computed(() => fileStem(design.value.name))

async function onExportPng() {
  const svg = frame.value?.svg
  if (!svg) return
  exporting.value = true
  try {
    const blob = await exportPng(svg, await artDataUrl(), canvasSize(design.value.type))
    const suffix = design.value.type === 'warlord' && side.value === 'bloodied' ? '-bloodied' : ''
    downloadBlob(blob, `${stem.value}${suffix}.png`)
  } catch (error) {
    toast.add({
      title: 'PNG export failed',
      description: error instanceof Error ? error.message : undefined,
      color: 'error',
      icon: 'i-fas-circle-exclamation',
    })
  } finally {
    exporting.value = false
  }
}

async function onSaveJson() {
  const json = serializeDesign(design.value, await artDataUrl())
  downloadBlob(new Blob([json], { type: 'application/json' }), `${stem.value}.card.json`)
}

async function onJsonFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (jsonInput.value) jsonInput.value.value = ''
  if (!file) return
  const result = parseDesign(await file.text())
  if (!result.ok) {
    toast.add({ title: 'Could not load design', description: result.error, color: 'error' })
    return
  }
  const { art, ...rest } = result.design
  releaseArt()
  design.value = { ...rest, art: emptyArt() }
  if (art.src) {
    try {
      await setArtFromBlob(await dataUrlToBlob(art.src), {
        zoom: art.zoom,
        offsetX: art.offsetX,
        offsetY: art.offsetY,
      })
    } catch {
      toast.add({ title: 'The saved artwork could not be read', color: 'warning' })
    }
  }
  toast.add({ title: `Loaded “${design.value.name}”`, color: 'success', icon: 'i-fas-check' })
}

function loadExample() {
  releaseArt()
  design.value = exampleDesign()
}
function startOver() {
  releaseArt()
  design.value = defaultDesign()
}

const sideItems = [
  { label: 'Hale', value: 'hale' },
  { label: 'Bloodied', value: 'bloodied' },
]

useSeoMeta({
  title: 'Card creator · Conquest Deckbuilder',
  description:
    'Design your own Warhammer 40,000: Conquest card with a live preview, then export it as a PNG or save it as JSON. Runs entirely in your browser.',
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-8 pb-16 sm:px-6 lg:px-8">
    <header class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div class="max-w-2xl">
        <p class="eyebrow">Forge of the fan-maker</p>
        <h1 class="stencil text-3xl sm:text-4xl">Card creator</h1>
        <p class="mt-3 text-toned">
          Design your own card and export it as an image. Everything stays in your browser: artwork
          is never uploaded. Cards made here are marked “Custom card – not an official card”.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <UButton
          icon="i-fas-wand-magic-sparkles"
          label="Load example"
          color="neutral"
          variant="outline"
          data-testid="load-example"
          @click="loadExample"
        />
        <UButton
          icon="i-fas-rotate-left"
          label="Start over"
          color="neutral"
          variant="ghost"
          @click="startOver"
        />
      </div>
    </header>

    <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:gap-12">
      <!-- Preview -->
      <section aria-label="Preview" class="min-w-0">
        <div class="lg:sticky lg:top-[calc(var(--ui-header-height)+1.5rem)]">
          <div
            class="mx-auto"
            :class="design.type === 'planet' ? 'max-w-[40rem]' : 'max-w-[28rem]'"
            data-testid="creator-preview"
          >
            <!-- Text is measured in the browser, so the preview renders client-side only. -->
            <ClientOnly>
              <CreatorCardFrame
                ref="frame"
                :key="fontsReady ? 'ready' : 'loading'"
                :design="design"
                :side="side"
                interactive
                class="h-auto w-full drop-shadow-[0_12px_24px_rgb(0_0_0/0.6)]"
                @pan="onPan"
                @zoom="onZoom"
              />
              <template #fallback>
                <div
                  class="metal-texture grid place-items-center rounded-[4.5%/3.2%] border border-(--plate-edge)"
                  :style="{
                    aspectRatio: `${canvasSize(design.type).width} / ${canvasSize(design.type).height}`,
                  }"
                >
                  <ServoSkullLoader label="Preparing the forge…" />
                </div>
              </template>
            </ClientOnly>
          </div>
          <div class="mx-auto mt-5 max-w-[28rem] space-y-4">
            <div v-if="design.type === 'warlord'" class="flex justify-center">
              <UTabs
                v-model="side"
                :items="sideItems"
                :content="false"
                size="sm"
                aria-label="Warlord side"
              />
            </div>
            <PlatePanel :rivets="false" :padded="false">
              <div class="space-y-3 p-4">
                <div class="flex flex-wrap items-center gap-2">
                  <UButton
                    icon="i-fas-image"
                    :label="design.art.src ? 'Replace artwork' : 'Upload artwork'"
                    color="neutral"
                    size="sm"
                    @click="artInput?.click()"
                  />
                  <UButton
                    v-if="design.art.src"
                    icon="i-fas-arrows-to-circle"
                    label="Re-centre"
                    color="neutral"
                    variant="outline"
                    size="sm"
                    @click="resetArt"
                  />
                  <UButton
                    v-if="design.art.src"
                    icon="i-fas-trash"
                    label="Remove"
                    color="neutral"
                    variant="ghost"
                    size="sm"
                    @click="removeArt"
                  />
                </div>
                <div v-if="design.art.src" class="flex items-center gap-3">
                  <UIcon name="i-fas-magnifying-glass-minus" class="size-4 text-muted" />
                  <USlider
                    v-model="zoomPercent"
                    :min="100"
                    :max="400"
                    :step="5"
                    aria-label="Artwork zoom"
                    class="flex-1"
                  />
                  <UIcon name="i-fas-magnifying-glass-plus" class="size-4 text-muted" />
                  <span class="w-12 text-end font-mono text-sm">{{ zoomPercent }}%</span>
                </div>
                <p class="text-xs text-muted">
                  {{
                    design.art.src
                      ? 'Drag the artwork to position it; scroll or use the slider to zoom.'
                      : 'PNG, JPEG, WebP or GIF. Your image stays on this device.'
                  }}
                </p>
              </div>
            </PlatePanel>
            <div class="grid grid-cols-2 gap-2">
              <UButton
                block
                icon="i-fas-download"
                label="Export PNG"
                :loading="exporting"
                data-testid="export-png"
                @click="onExportPng"
              />
              <UButton
                block
                icon="i-fas-floppy-disk"
                label="Save JSON"
                color="neutral"
                data-testid="save-json"
                @click="onSaveJson"
              />
              <UButton
                block
                class="col-span-2"
                icon="i-fas-folder-open"
                label="Load a saved design"
                color="neutral"
                variant="outline"
                @click="jsonInput?.click()"
              />
            </div>
            <p class="text-center text-xs text-muted">
              PNG export is {{ canvasSize(design.type).width }} ×
              {{ canvasSize(design.type).height }} pixels. Fonts: Black Ops One, Saira and Share
              Tech Mono (SIL Open Font Licence).
            </p>
          </div>
        </div>
      </section>

      <!-- Form -->
      <section aria-label="Card details" class="min-w-0">
        <CreatorFields v-model="design" />
      </section>
    </div>

    <input
      ref="artInput"
      type="file"
      accept="image/png,image/jpeg,image/webp,image/gif"
      class="sr-only"
      tabindex="-1"
      aria-hidden="true"
      @change="onArtFile"
    />
    <input
      ref="jsonInput"
      type="file"
      accept="application/json,.json"
      class="sr-only"
      tabindex="-1"
      aria-hidden="true"
      @change="onJsonFile"
    />
  </div>
</template>
