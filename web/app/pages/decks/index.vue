<script setup lang="ts">
import type { LocationQueryRaw } from 'vue-router'
import type { CardPage, CardSummary } from '#shared/api/cards'
import type { DeckPage } from '#shared/api/decks'
import {
  DECK_TAGS,
  FACTIONS as FACTION_LIST,
  FACTION_NAMES,
  type DeckTag,
  type Faction,
} from '#shared/domain'
import { FORMAT_SLUGS, type FormatSlug } from '#shared/rules'
import { FORMAT_LABELS, tagLabel } from '~/utils/deck-rules'

const PAGE_SIZE = 20
const SORTS = [
  { label: 'Newest', value: 'published' },
  { label: 'Most liked', value: 'likes' },
  { label: 'Recently updated', value: 'updated' },
  { label: 'Name', value: 'name' },
] as const
type Sort = (typeof SORTS)[number]['value']

interface SearchState {
  q: string
  creator: string
  warlord: string[]
  faction: Faction[]
  tag: DeckTag[]
  format: FormatSlug[]
  card: string[]
  sort: Sort
  order: 'asc' | 'desc' | null
  page: number
}

const route = useRoute()

function list(value: unknown): string[] {
  const values = Array.isArray(value) ? value : value ? [value] : []
  return values
    .flatMap((v) => String(v ?? '').split(','))
    .map((v) => v.trim())
    .filter(Boolean)
}
function first(value: unknown): string {
  return String((Array.isArray(value) ? value[0] : value) ?? '').trim()
}

const state = computed<SearchState>(() => {
  const q = route.query
  const sort = first(q.sort)
  const order = first(q.order)
  const page = Number(first(q.page))
  return {
    q: first(q.q).slice(0, 100),
    creator: first(q.creator).slice(0, 64),
    warlord: list(q.warlord),
    faction: list(q.faction).filter((f): f is Faction =>
      (FACTION_LIST as readonly string[]).includes(f),
    ),
    tag: list(q.tag).filter((t): t is DeckTag => (DECK_TAGS as readonly string[]).includes(t)),
    format: list(q.format).filter((f): f is FormatSlug =>
      (FORMAT_SLUGS as readonly string[]).includes(f),
    ),
    card: list(q.card),
    sort: SORTS.some((s) => s.value === sort) ? (sort as Sort) : 'published',
    order: order === 'asc' || order === 'desc' ? order : null,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
})

function toQuery(s: SearchState): LocationQueryRaw {
  const out: LocationQueryRaw = {}
  if (s.q) out.q = s.q
  if (s.creator) out.creator = s.creator
  for (const key of ['warlord', 'faction', 'tag', 'format', 'card'] as const) {
    if (s[key].length) out[key] = s[key].join(',')
  }
  if (s.sort !== 'published') out.sort = s.sort
  if (s.order) out.order = s.order
  if (s.page > 1) out.page = String(s.page)
  return out
}

const apiQuery = computed(() => {
  const s = state.value
  const out: Record<string, string | number> = { sort: s.sort, page: s.page, pageSize: PAGE_SIZE }
  if (s.q) out.q = s.q
  if (s.creator) out.creator = s.creator
  if (s.warlord.length) out.warlord = s.warlord.join(',')
  if (s.faction.length) out.faction = s.faction.join(',')
  if (s.tag.length) out.tag = s.tag.join(',')
  if (s.format.length) out.format = s.format.join(',')
  if (s.card.length) out.containsCard = s.card.join(',')
  if (s.order) out.order = s.order
  return out
})

const { data, status, error, refresh } = await useFetch<DeckPage>('/api/v1/decks', {
  key: 'deck-search',
  query: apiQuery,
})
const { data: warlords } = useLazyFetch<CardPage>('/api/v1/cards', {
  key: 'deck-search-warlords',
  query: { type: 'warlord', pageSize: 100, sort: 'name' },
})

function update(patch: Partial<SearchState>) {
  const next = { ...state.value, ...patch }
  if (!('page' in patch)) next.page = 1
  return navigateTo({ path: '/decks', query: toQuery(next) })
}

// Text boxes are debounced into the URL.
const qText = ref(state.value.q)
const creatorText = ref(state.value.creator)
let timer: ReturnType<typeof setTimeout> | undefined
watch([qText, creatorText], ([q, creator]) => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (q.trim() !== state.value.q || creator.trim() !== state.value.creator) {
      void update({ q: q.trim(), creator: creator.trim() })
    }
  }, 350)
})
watch(
  () => [state.value.q, state.value.creator],
  ([q, creator]) => {
    if (q !== qText.value.trim()) qText.value = q!
    if (creator !== creatorText.value.trim()) creatorText.value = creator!
  },
)
onBeforeUnmount(() => clearTimeout(timer))

const warlordItems = computed(() =>
  (warlords.value?.items ?? []).map((w) => ({ label: w.name, value: w.slug })),
)
const factionItems: { label: string; value: string }[] = FACTION_LIST.filter(
  (f) => f !== 'neutral',
).map((f) => ({ label: FACTION_NAMES[f], value: f }))
const tagItems = DECK_TAGS.map((t) => ({ label: tagLabel(t), value: t }))
const formatItems = FORMAT_SLUGS.map((f) => ({ label: FORMAT_LABELS[f], value: f }))

const warlordModel = computed({
  get: () => state.value.warlord,
  set: (warlord: string[]) => void update({ warlord }),
})
const factionModel = computed<string[]>({
  get: () => state.value.faction,
  set: (faction) => void update({ faction: faction as Faction[] }),
})
const tagModel = computed({
  get: () => state.value.tag,
  set: (tag: DeckTag[]) => void update({ tag }),
})
const formatModel = computed({
  get: () => state.value.format,
  set: (format: FormatSlug[]) => void update({ format }),
})
const sortModel = computed({
  get: () => state.value.sort,
  set: (sort: Sort) => void update({ sort, order: null }),
})
const effectiveOrder = computed(
  () => state.value.order ?? (state.value.sort === 'name' ? 'asc' : 'desc'),
)

// Card names for the "contains" chips.
const cardNames = useState<Record<string, string>>('deck-search-card-names', () => ({}))
function addCard(card: CardSummary) {
  cardNames.value = { ...cardNames.value, [card.slug]: card.name }
  if (!state.value.card.includes(card.slug)) void update({ card: [...state.value.card, card.slug] })
}
function cardName(slug: string) {
  return (
    cardNames.value[slug] ??
    slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
  )
}

const activeCount = computed(() => {
  const s = state.value
  return (
    (s.q ? 1 : 0) +
    (s.creator ? 1 : 0) +
    s.warlord.length +
    s.faction.length +
    s.tag.length +
    s.format.length +
    s.card.length
  )
})
function clearAll() {
  qText.value = ''
  creatorText.value = ''
  return navigateTo({ path: '/decks' })
}

const total = computed(() => data.value?.total ?? 0)
const pending = computed(() => status.value === 'pending')
const pageTo = (page: number) => ({ path: '/decks', query: toQuery({ ...state.value, page }) })
const number = new Intl.NumberFormat('en-GB')
const filtersOpen = ref(false)

useSeoMeta({
  title: 'Published decks · Conquest Deckbuilder',
  description:
    'Search Warhammer 40,000: Conquest decks published by the community, by warlord, faction, card, tag and format.',
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-8 sm:px-6 lg:px-8">
    <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">The deck archive</p>
        <h1 class="stencil text-3xl sm:text-4xl">Published decks</h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <BuilderImportDialog />
        <UButton to="/builder" icon="i-fas-pen-to-square" label="Build a deck" />
      </div>
    </header>

    <div class="grid gap-8 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      <aside :class="filtersOpen ? '' : 'max-lg:hidden'" aria-label="Deck filters">
        <PlatePanel :rivets="false" class="lg:sticky lg:top-[calc(var(--ui-header-height)+1rem)]">
          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="stencil text-lg">Filters</h2>
              <UButton
                v-if="activeCount"
                size="xs"
                color="neutral"
                variant="ghost"
                icon="i-fas-rotate-left"
                label="Clear"
                @click="clearAll"
              />
            </div>
            <UFormField label="Deck name">
              <UInput
                v-model="qText"
                type="search"
                placeholder="Words in the name"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Creator">
              <UInput v-model="creatorText" type="search" placeholder="Username" class="w-full" />
            </UFormField>
            <UFormField label="Warlord">
              <USelectMenu
                v-model="warlordModel"
                :items="warlordItems"
                value-key="value"
                multiple
                placeholder="Any warlord"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Faction">
              <USelectMenu
                v-model="factionModel"
                :items="factionItems"
                value-key="value"
                multiple
                placeholder="Any faction"
                class="w-full"
                :search-input="false"
              />
            </UFormField>
            <UFormField label="Contains card">
              <DeckCardAutocomplete
                placeholder="Add a card…"
                label="Contains card"
                @select="addCard"
              />
              <ul v-if="state.card.length" class="mt-2 flex flex-wrap gap-1.5">
                <li v-for="slug in state.card" :key="slug">
                  <UBadge color="neutral" variant="outline" class="gap-1">
                    {{ cardName(slug) }}
                    <button
                      type="button"
                      class="ms-0.5 opacity-70 hover:opacity-100"
                      :aria-label="`Remove ${cardName(slug)}`"
                      @click="update({ card: state.card.filter((c) => c !== slug) })"
                    >
                      <UIcon name="i-fas-xmark" class="size-3" />
                    </button>
                  </UBadge>
                </li>
              </ul>
            </UFormField>
            <UFormField label="Tags">
              <USelectMenu
                v-model="tagModel"
                :items="tagItems"
                value-key="value"
                multiple
                placeholder="Any tags"
                class="w-full"
                :search-input="false"
              />
            </UFormField>
            <UFormField label="Format">
              <USelectMenu
                v-model="formatModel"
                :items="formatItems"
                value-key="value"
                multiple
                placeholder="Any format"
                class="w-full"
                :search-input="false"
              />
            </UFormField>
          </div>
        </PlatePanel>
      </aside>

      <section aria-labelledby="deck-results" class="min-w-0">
        <div
          class="flex flex-wrap items-center justify-between gap-3 border-b border-(--rule-soft) pb-3"
        >
          <div class="flex items-center gap-3">
            <UButton
              class="lg:hidden"
              color="neutral"
              variant="outline"
              icon="i-fas-sliders"
              :label="activeCount ? `Filters (${activeCount})` : 'Filters'"
              :aria-expanded="filtersOpen ? 'true' : 'false'"
              @click="filtersOpen = !filtersOpen"
            />
            <h2
              id="deck-results"
              class="font-mono text-sm tracking-wider text-toned uppercase"
              aria-live="polite"
            >
              <span class="text-highlighted">{{ number.format(total) }}</span>
              {{ total === 1 ? 'deck' : 'decks' }}
            </h2>
          </div>
          <div class="flex items-center gap-2">
            <USelect
              v-model="sortModel"
              :items="[...SORTS]"
              size="sm"
              class="w-44"
              aria-label="Sort by"
            />
            <UButton
              size="sm"
              color="neutral"
              variant="outline"
              :icon="
                effectiveOrder === 'desc'
                  ? 'i-fas-arrow-down-wide-short'
                  : 'i-fas-arrow-up-short-wide'
              "
              :aria-label="
                effectiveOrder === 'desc'
                  ? 'Descending: switch to ascending'
                  : 'Ascending: switch to descending'
              "
              @click="update({ order: effectiveOrder === 'desc' ? 'asc' : 'desc' })"
            />
          </div>
        </div>

        <PlatePanel v-if="error" class="mt-6" title="Transmission lost" eyebrow="Cogitator fault">
          <p class="text-muted">The deck archive could not be reached.</p>
          <UButton
            class="mt-4"
            icon="i-fas-rotate-left"
            label="Try again"
            color="neutral"
            variant="outline"
            @click="() => refresh()"
          />
        </PlatePanel>
        <div v-else-if="!data && pending" class="grid place-items-center py-24">
          <ServoSkullLoader label="Searching the archive…" />
        </div>
        <PlatePanel
          v-else-if="data && total === 0"
          class="mt-6"
          title="No decks found"
          eyebrow="Archive search"
        >
          <p class="text-muted">No published deck matches these filters.</p>
          <div class="mt-4 flex flex-wrap gap-2">
            <UButton
              v-if="activeCount"
              icon="i-fas-rotate-left"
              label="Clear filters"
              color="neutral"
              variant="outline"
              @click="clearAll"
            />
            <UButton to="/builder" icon="i-fas-pen-to-square" label="Build one yourself" />
          </div>
        </PlatePanel>
        <div v-else :class="pending ? 'opacity-60 transition-opacity' : ''">
          <ul class="divide-y divide-(--rule-soft)" data-testid="deck-list">
            <li v-for="deck in data?.items ?? []" :key="deck.key">
              <DeckRow :deck="deck" />
            </li>
          </ul>
          <div v-if="total > PAGE_SIZE" class="mt-8 flex justify-center">
            <UPagination
              :page="state.page"
              :items-per-page="PAGE_SIZE"
              :total="total"
              :to="pageTo"
              :sibling-count="1"
              show-edges
            />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
