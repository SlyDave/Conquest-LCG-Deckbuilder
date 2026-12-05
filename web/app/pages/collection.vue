<script setup lang="ts">
import type { z } from 'zod'
import type { Cycle, Pack } from '#shared/api/catalogue'
import { COLLECTION_MAX_COPIES, PACK_KIND_NAMES } from '#shared/domain'
import { releaseSections, unofficialTag } from '~/utils/card-filters'
import {
  cyclesOwnedState,
  sameCollection,
  setCyclesOwned,
  setPackCopies,
  setPackOwned,
  type OwnedPacks,
} from '~/utils/collection'

definePageMeta({ middleware: 'auth' })

type PackItem = z.infer<typeof Pack>
type CycleItem = z.infer<typeof Cycle>

const [{ data: cycles, error }, { data: packs }] = await Promise.all([
  useFetch<{ items: CycleItem[] }>('/api/v1/cycles', { key: 'cycles' }),
  useFetch<{ items: PackItem[] }>('/api/v1/packs', { key: 'packs' }),
])
const { owned: saved, load, save } = useCollection()
const toast = useToast()

const loadFailed = ref(false)
await useAsyncData('my-collection', () => load(true).catch(() => ((loadFailed.value = true), null)))

/** What the page shows: the saved collection plus changes not yet saved. */
const draft = ref<OwnedPacks>({ ...(saved.value ?? {}) })
watch(saved, (value) => {
  if (value && !pending.value) draft.value = { ...value }
})

const packBySlug = computed(() => new Map((packs.value?.items ?? []).map((p) => [p.slug, p])))
const order = computed(() => (packs.value?.items ?? []).map((p) => p.slug))
const sections = computed(() =>
  releaseSections(cycles.value?.items ?? []).map((section) => ({
    ...section,
    cycles: section.cycles.map((cycle) => ({
      ...cycle,
      items: cycle.packs.flatMap((p) => {
        const pack = packBySlug.value.get(p.slug)
        return pack ? [pack] : []
      }),
    })),
  })),
)

const number = new Intl.NumberFormat('en-GB')
const summary = computed(() => {
  const all = packs.value?.items ?? []
  const mine = all.filter((p) => draft.value[p.slug])
  return {
    packs: all.length,
    ownedPacks: mine.length,
    cards: all.reduce((n, p) => n + p.cardCount, 0),
    ownedCards: mine.reduce((n, p) => n + p.cardCount, 0),
  }
})

// ---- Saving: every change is saved shortly after it is made ---------------------------------

type SaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'error'
const saveState = ref<SaveState>('idle')
const pending = computed(() => saveState.value === 'pending' || saveState.value === 'saving')
let timer: ReturnType<typeof setTimeout> | undefined

function change(next: OwnedPacks) {
  draft.value = next
  saveState.value = 'pending'
  clearTimeout(timer)
  timer = setTimeout(flush, 600)
}

async function flush() {
  clearTimeout(timer)
  if (saved.value && sameCollection(draft.value, saved.value)) {
    saveState.value = 'saved'
    return
  }
  saveState.value = 'saving'
  const sending = { ...draft.value }
  try {
    await save(sending, order.value)
    // More changes may have come in while saving; they get their own save.
    if (!sameCollection(draft.value, sending)) {
      saveState.value = 'pending'
      timer = setTimeout(flush, 600)
    } else {
      saveState.value = 'saved'
    }
  } catch {
    saveState.value = 'error'
    toast.add({
      title: 'Your collection was not saved',
      description: 'Check your connection and try again.',
      color: 'error',
      icon: 'i-fas-triangle-exclamation',
    })
  }
}
onBeforeUnmount(() => {
  if (saveState.value === 'pending') flush()
})

const statusText = computed(
  () =>
    ({
      idle: '',
      pending: 'Unsaved changes…',
      saving: 'Saving…',
      saved: 'All changes saved',
      error: 'Not saved',
    })[saveState.value],
)

// ---- Edits ---------------------------------------------------------------------------------

const copyItems = Array.from({ length: COLLECTION_MAX_COPIES }, (_, i) => ({
  label: i === 0 ? '1 copy' : `${i + 1} copies`,
  value: i + 1,
}))

function togglePack(slug: string, on: boolean | 'indeterminate') {
  change(setPackOwned(draft.value, slug, on === true))
}
function setCopies(slug: string, copies: number) {
  change(setPackCopies(draft.value, slug, copies))
}
function toggleCycles(list: { slug: string; packs: { slug: string }[] }[], on: boolean) {
  change(setCyclesOwned(draft.value, list, on))
}
const allOfficial = computed(() => (cycles.value?.items ?? []).filter((c) => c.official))
function clearAll() {
  change({})
}

useSeoMeta({ title: 'My collection · Conquest Deckbuilder', robots: 'noindex' })
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 pt-8 pb-24 sm:px-6">
    <header class="mb-8">
      <p class="eyebrow">Munitorum ledger</p>
      <h1 class="stencil text-3xl sm:text-4xl">My collection</h1>
      <p class="mt-2 max-w-prose text-muted">
        Tick the packs you own. Set how many copies when you have more than one, such as three Core
        Sets. Then filter the card list and the deck builder to the cards you can actually play
        with.
      </p>
    </header>

    <UAlert
      v-if="error || loadFailed"
      class="mb-6"
      color="warning"
      variant="subtle"
      icon="i-fas-triangle-exclamation"
      title="Your collection could not be loaded"
      description="Please reload the page in a moment. Nothing you saved before has been lost."
      data-testid="collection-error"
    />

    <PlatePanel class="mb-8" title="Summary" eyebrow="Inventory">
      <dl class="grid grid-cols-2 gap-4 sm:grid-cols-4" data-testid="collection-summary">
        <div>
          <dt class="text-xs tracking-wider text-muted uppercase">Packs</dt>
          <dd class="font-mono text-2xl text-highlighted">
            {{ summary.ownedPacks }}<span class="text-base text-muted">/{{ summary.packs }}</span>
          </dd>
        </div>
        <div>
          <dt class="text-xs tracking-wider text-muted uppercase">Different cards</dt>
          <dd class="font-mono text-2xl text-highlighted">
            {{ number.format(summary.ownedCards)
            }}<span class="text-base text-muted">/{{ number.format(summary.cards) }}</span>
          </dd>
        </div>
        <div class="col-span-2 flex flex-wrap items-center gap-2 sm:justify-end">
          <UButton
            to="/cards?owned=true"
            icon="i-fas-layer-group"
            label="Cards I own"
            size="sm"
            color="primary"
            variant="outline"
            :disabled="summary.ownedPacks === 0"
          />
          <UButton
            to="/cards?owned=false"
            icon="i-fas-magnifying-glass"
            label="Cards I’m missing"
            size="sm"
            color="neutral"
            variant="outline"
          />
        </div>
      </dl>
      <template #footer>
        <div class="flex flex-wrap gap-2">
          <UButton
            icon="i-fas-check"
            label="I own every official release"
            size="sm"
            color="neutral"
            variant="ghost"
            @click="toggleCycles(allOfficial, true)"
          />
          <UButton
            icon="i-fas-xmark"
            label="Clear my collection"
            size="sm"
            color="neutral"
            variant="ghost"
            :disabled="summary.ownedPacks === 0"
            @click="clearAll"
          />
        </div>
      </template>
    </PlatePanel>

    <div class="space-y-12">
      <section
        v-for="section in sections"
        :key="section.key"
        :aria-labelledby="`section-${section.key}`"
      >
        <div
          class="mb-5 flex flex-wrap items-end justify-between gap-3 border-b-2 pb-3"
          :class="section.official ? 'border-gilt-400/60' : 'border-(--ui-secondary)/60'"
        >
          <h2 :id="`section-${section.key}`" class="stencil text-xl sm:text-2xl">
            {{ section.label }}
          </h2>
          <UCheckbox
            :model-value="cyclesOwnedState(draft, section.cycles)"
            label="Own all"
            @update:model-value="(v) => toggleCycles(section.cycles, v === true)"
          />
        </div>

        <ul class="space-y-4">
          <li
            v-for="cycle in section.cycles"
            :key="cycle.slug"
            class="plate p-4"
            :data-cycle="cycle.slug"
          >
            <!-- A cycle of several packs gets a whole-cycle toggle above its packs. -->
            <div
              v-if="cycle.items.length > 1"
              class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-default pb-3"
            >
              <UCheckbox
                :model-value="cyclesOwnedState(draft, [cycle])"
                :ui="{ label: 'stencil text-base text-highlighted' }"
                :label="cycle.name"
                :data-testid="`cycle-${cycle.slug}`"
                @update:model-value="(v) => toggleCycles([cycle], v === true)"
              />
              <span class="font-mono text-xs text-muted">
                {{ cycle.items.filter((p) => draft[p.slug]).length }}/{{ cycle.items.length }}
                owned
                <template v-if="!cycle.official"> · {{ unofficialTag(cycle) }}</template>
              </span>
            </div>
            <ul class="space-y-2" :class="{ 'ps-6': cycle.items.length > 1 }">
              <li
                v-for="pack in cycle.items"
                :key="pack.slug"
                class="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1"
                :data-pack="pack.slug"
              >
                <div class="flex min-w-0 items-center gap-2">
                  <UCheckbox
                    :model-value="!!draft[pack.slug]"
                    :label="pack.name"
                    :ui="{
                      label:
                        cycle.items.length > 1
                          ? 'text-highlighted'
                          : 'stencil text-base text-highlighted',
                    }"
                    :data-testid="`pack-${pack.slug}`"
                    @update:model-value="(v) => togglePack(pack.slug, v)"
                  />
                  <UButton
                    :to="`/packs/${pack.slug}`"
                    icon="i-fas-arrow-up-right-from-square"
                    size="xs"
                    color="neutral"
                    variant="link"
                    :aria-label="`See what’s in ${pack.name}`"
                  />
                </div>
                <div class="flex items-center gap-3">
                  <span class="hidden font-mono text-xs text-muted sm:inline">
                    {{ PACK_KIND_NAMES[pack.kind] }} · {{ pack.cardCount }} cards
                    <template v-if="cycle.items.length === 1 && !cycle.official">
                      · {{ unofficialTag(cycle) }}</template
                    >
                  </span>
                  <USelect
                    v-if="draft[pack.slug]"
                    :model-value="draft[pack.slug]"
                    :items="copyItems"
                    value-key="value"
                    size="xs"
                    class="w-28"
                    :aria-label="`Copies of ${pack.name}`"
                    :data-testid="`copies-${pack.slug}`"
                    @update:model-value="(v) => setCopies(pack.slug, Number(v))"
                  />
                </div>
              </li>
            </ul>
          </li>
        </ul>
      </section>
    </div>

    <div
      class="fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-4 transition-opacity"
      :class="saveState === 'idle' ? 'pointer-events-none opacity-0' : 'opacity-100'"
      aria-live="polite"
    >
      <div
        class="plate flex items-center gap-3 px-4 py-2 text-sm shadow-lg"
        data-testid="save-status"
      >
        <UIcon
          :name="
            saveState === 'error'
              ? 'i-fas-triangle-exclamation'
              : saveState === 'saved'
                ? 'i-fas-circle-check'
                : 'i-fas-spinner-third'
          "
          :class="[
            saveState === 'error' ? 'text-error' : saveState === 'saved' ? 'text-success' : '',
            pending ? 'animate-spin' : '',
          ]"
        />
        <span>{{ statusText }}</span>
        <UButton
          v-if="saveState === 'error'"
          label="Try again"
          size="xs"
          color="neutral"
          variant="outline"
          @click="flush"
        />
      </div>
    </div>
  </div>
</template>
