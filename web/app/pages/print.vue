<script setup lang="ts">
import type { CardPage, CardSummary } from '#shared/api/cards'
import type { Deck } from '#shared/api/decks'
import {
  A4,
  CARD_MM,
  GRID,
  PER_PAGE,
  cutMarks,
  expandLines,
  pageCount,
  paginate,
  sheetMargins,
  type PrintLine,
} from '~/utils/print-layout'

useSeoMeta({
  title: 'Print proxies · Conquest Deckbuilder',
  description: 'Print a Conquest deck or any cards at true size (63 × 88 mm), nine to an A4 page.',
})

const route = useRoute()
const toast = useToast()

interface Line extends PrintLine {
  bloodiedAvailable?: boolean
}
const lines = ref<Line[]>([])
const includeBloodied = ref(true)
const includeTokens = ref(false)
const tokenCounts = ref<Record<string, number>>({})
const deckKey = ref(typeof route.query.deck === 'string' ? route.query.deck : '')
const loadingDeck = ref(false)
const deckName = ref<string | null>(null)

const { data: tokens } = useLazyFetch<CardPage>('/api/v1/cards', {
  key: 'print-tokens',
  query: { type: 'token', pageSize: 50, sort: 'name' },
  server: false,
})

function addLine(card: Pick<CardSummary, 'slug' | 'name' | 'type' | 'images'>, quantity = 1) {
  const existing = lines.value.find((l) => l.slug === card.slug)
  if (existing) existing.quantity += quantity
  else {
    lines.value.push({
      slug: card.slug,
      name: card.name,
      quantity,
      kind: 'cards',
      bloodiedAvailable: card.type === 'warlord' && card.images.bloodied,
    })
  }
}

async function loadDeck() {
  const key = deckKey.value.trim()
  if (!key) return
  loadingDeck.value = true
  try {
    const { deck } = await $fetch<{ deck: Deck }>(`/api/v1/decks/${encodeURIComponent(key)}`)
    lines.value = []
    addLine(deck.warlord)
    for (const l of deck.signatureSquad) addLine(l.card, l.quantity)
    if (deck.pledge) addLine(deck.pledge)
    if (deck.synapse) addLine(deck.synapse)
    for (const l of deck.cards) addLine(l.card, l.quantity)
    deckName.value = deck.name
    if (route.query.deck !== key) await navigateTo({ query: { deck: key } }, { replace: true })
  } catch (e) {
    const status = toProblem(e).status
    toast.add({
      title: status === 404 ? 'No deck has that key' : 'The deck could not be loaded',
      color: 'error',
    })
  } finally {
    loadingDeck.value = false
  }
}
onMounted(() => {
  if (deckKey.value) void loadDeck()
})

function setQuantity(line: Line, n: number) {
  line.quantity = Math.max(0, Math.min(99, Math.floor(n || 0)))
}
function removeLine(line: Line) {
  lines.value = lines.value.filter((l) => l !== line)
}

const printLines = computed<PrintLine[]>(() => {
  const out: PrintLine[] = []
  for (const l of lines.value) {
    out.push({ slug: l.slug, name: l.name, quantity: l.quantity, kind: 'cards' })
    if (includeBloodied.value && l.bloodiedAvailable && l.quantity > 0) {
      out.push({ slug: l.slug, name: l.name, quantity: 1, kind: 'cards', variant: 'bloodied' })
    }
  }
  if (includeTokens.value) {
    for (const t of tokens.value?.items ?? []) {
      const n = tokenCounts.value[t.slug] ?? 0
      if (n > 0) out.push({ slug: t.slug, name: t.name, quantity: n, kind: 'cards' })
    }
  }
  return out
})
const copies = computed(() => expandLines(printLines.value))
const pages = computed(() => paginate(copies.value))
const totalPages = computed(() => pageCount(copies.value.length))
const cardTotal = computed(() => lines.value.reduce((s, l) => s + l.quantity, 0))

const margins = sheetMargins()
const marks = cutMarks()
// Card boxes as percentages of the sheet, so the screen preview and print match exactly.
function cellStyle(index: number) {
  const col = index % GRID.columns
  const row = Math.floor(index / GRID.columns)
  return {
    left: `${((margins.left + col * CARD_MM.width) / A4.width) * 100}%`,
    top: `${((margins.top + row * CARD_MM.height) / A4.height) * 100}%`,
    width: `${(CARD_MM.width / A4.width) * 100}%`,
    height: `${(CARD_MM.height / A4.height) * 100}%`,
  }
}

function print() {
  window.print()
}
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-8 sm:px-6 lg:px-8">
    <header class="no-print mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Proxy printout</p>
        <h1 class="stencil text-3xl sm:text-4xl">Print cards</h1>
        <p class="mt-2 max-w-2xl text-toned">
          True-size cards (63 × 88 mm), nine to an A4 page with cut marks. Print at 100% scale
          (“actual size”) with margins set to none.
        </p>
      </div>
      <UButton
        size="lg"
        icon="i-fas-print"
        label="Print"
        :disabled="copies.length === 0"
        data-testid="print-button"
        @click="print"
      />
    </header>

    <div class="grid gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <aside class="no-print space-y-5">
        <PlatePanel title="Cards to print" :rivets="false">
          <div class="space-y-4">
            <form class="flex gap-2" @submit.prevent="loadDeck">
              <UInput
                v-model="deckKey"
                placeholder="Deck key"
                aria-label="Deck key"
                class="flex-1 font-mono"
              />
              <UButton
                type="submit"
                label="Load deck"
                :loading="loadingDeck"
                color="neutral"
                variant="outline"
              />
            </form>
            <p v-if="deckName" class="text-sm text-muted">Loaded “{{ deckName }}”.</p>
            <UFormField label="Add a card">
              <DeckCardAutocomplete placeholder="Search for a card…" @select="(c) => addLine(c)" />
            </UFormField>

            <ul
              v-if="lines.length"
              class="max-h-96 divide-y divide-(--rule-soft) overflow-y-auto"
              data-testid="print-lines"
            >
              <li
                v-for="line in lines"
                :key="line.slug"
                class="flex items-center gap-2 py-1.5 text-sm"
              >
                <span class="min-w-0 flex-1 truncate text-highlighted">{{ line.name }}</span>
                <UInputNumber
                  :model-value="line.quantity"
                  :min="0"
                  :max="99"
                  size="xs"
                  class="w-24"
                  :aria-label="`Copies of ${line.name}`"
                  @update:model-value="(n: number | null) => setQuantity(line, n ?? 0)"
                />
                <UButton
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  icon="i-fas-xmark"
                  :aria-label="`Remove ${line.name}`"
                  @click="removeLine(line)"
                />
              </li>
            </ul>
            <p v-else class="text-sm text-muted">Load a deck by its key or add cards one by one.</p>
            <UButton
              v-if="lines.length"
              size="xs"
              color="neutral"
              variant="ghost"
              icon="i-fas-trash"
              label="Clear the list"
              @click="lines = []"
            />
          </div>
        </PlatePanel>

        <PlatePanel title="Options" :rivets="false">
          <div class="space-y-3">
            <USwitch v-model="includeBloodied" label="Include bloodied warlord sides" />
            <USwitch v-model="includeTokens" label="Include tokens" />
            <ul v-if="includeTokens" class="space-y-1.5 ps-1">
              <li
                v-for="t in tokens?.items ?? []"
                :key="t.slug"
                class="flex items-center gap-2 text-sm"
              >
                <span class="flex-1 truncate">{{ t.name }}</span>
                <UInputNumber
                  :model-value="tokenCounts[t.slug] ?? 0"
                  :min="0"
                  :max="30"
                  size="xs"
                  class="w-24"
                  :aria-label="`Copies of ${t.name}`"
                  @update:model-value="
                    (n: number | null) => (tokenCounts = { ...tokenCounts, [t.slug]: n ?? 0 })
                  "
                />
              </li>
            </ul>
          </div>
        </PlatePanel>
        <CogitatorPanel
          title="Print job"
          :rows="[
            { label: 'Cards in list', value: cardTotal },
            { label: 'Copies to print', value: copies.length },
            { label: 'A4 pages', value: totalPages },
            { label: 'Per page', value: PER_PAGE },
          ]"
        />
      </aside>

      <section aria-label="Print preview" class="print-area min-w-0">
        <p
          v-if="copies.length === 0"
          class="no-print grid h-64 place-items-center rounded-(--ui-radius) border border-dashed border-(--rule-soft) text-muted"
        >
          The preview appears here.
        </p>
        <div class="space-y-6" data-testid="print-sheets">
          <div
            v-for="(sheet, p) in pages"
            :key="p"
            class="sheet"
            :aria-label="`Page ${p + 1} of ${pages.length}`"
          >
            <svg class="cut-marks" :viewBox="`0 0 ${A4.width} ${A4.height}`" aria-hidden="true">
              <line v-for="(m, i) in marks" :key="i" :x1="m.x1" :y1="m.y1" :x2="m.x2" :y2="m.y2" />
            </svg>
            <div v-for="(item, i) in sheet" :key="i" class="cell" :style="cellStyle(i)">
              <CardImage
                :slug="item.slug"
                :name="item.name"
                :variant="item.variant"
                size="full"
                sizes="730px"
                eager
              />
            </div>
            <span class="no-print page-no">{{ p + 1 }} / {{ pages.length }}</span>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.sheet {
  position: relative;
  width: min(100%, 210mm);
  aspect-ratio: 210 / 297;
  margin-inline: auto;
  background: #fff;
  box-shadow:
    0 0 0 1px rgb(0 0 0 / 0.4),
    0 10px 30px rgb(0 0 0 / 0.45);
  overflow: hidden;
}
.cell {
  position: absolute;
}
.cell :deep(img),
.cell :deep(> *) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 0 !important;
}
.cut-marks {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.cut-marks line {
  stroke: #000;
  stroke-width: 0.2;
}
.page-no {
  position: absolute;
  right: 3%;
  bottom: 1.5%;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: #555;
}

@media print {
  .sheet {
    width: 210mm;
    height: 297mm;
    margin: 0;
    box-shadow: none;
    break-after: page;
  }
  .sheet:last-child {
    break-after: auto;
  }
  .print-area :deep(.space-y-6 > * + *) {
    margin-top: 0;
  }
}
</style>

<style>
@media print {
  @page {
    size: A4 portrait;
    margin: 0;
  }
  html,
  body {
    background: #fff !important;
  }
  .page-texture {
    background: #fff !important;
  }
  .page-texture > :not(main),
  .no-print {
    display: none !important;
  }
  main#main > div {
    max-width: none !important;
    padding: 0 !important;
  }
  main#main .grid {
    display: block !important;
  }
}
</style>
