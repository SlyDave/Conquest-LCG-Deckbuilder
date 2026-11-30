<script setup lang="ts">
import type { CardDetail } from '#shared/api/cards'
import type { Deck, DeckStats } from '#shared/api/decks'
import type { z } from 'zod'
import { CARD_TYPES, FACTION_NAMES, type Faction } from '#shared/domain'
import { CARD_TYPE_LABELS } from '~/utils/card-meta'

type Stats = z.infer<typeof DeckStats>

const route = useRoute()
const key = computed(() => String(route.params.key ?? ''))

const [{ data, error }, { data: stats }] = await Promise.all([
  useFetch<{ deck: Deck }>(() => `/api/v1/decks/${encodeURIComponent(key.value)}`, {
    key: `deck-${key.value}`,
  }),
  useFetch<Stats>(() => `/api/v1/decks/${encodeURIComponent(key.value)}/stats`, {
    key: `deck-stats-${key.value}`,
  }),
])
if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'Deck not found',
    fatal: true,
  })
}
const deck = computed(() => data.value!.deck)
const { data: warlordDetail } = useLazyFetch<CardDetail>(
  () => `/api/v1/cards/${deck.value.warlord.slug}`,
  { key: `card-${deck.value.warlord.slug}` },
)
const handSize = computed(() => warlordDetail.value?.warlord?.startingHand ?? 7)

const typeBars = computed(() =>
  CARD_TYPES.filter((t) => (stats.value?.byType[t] ?? 0) > 0).map((t) => ({
    label: CARD_TYPE_LABELS[t],
    value: stats.value!.byType[t] ?? 0,
  })),
)
const costBars = computed(() => {
  const curve = stats.value?.costCurve ?? []
  if (!curve.length) return []
  const top = Math.max(...curve.map((c) => c.cost))
  return Array.from({ length: top + 1 }, (_, cost) => ({
    label: String(cost),
    value: curve.find((c) => c.cost === cost)?.count ?? 0,
    color: 'var(--color-plasma-400)',
  }))
})
const factionBars = computed(() =>
  (Object.entries(stats.value?.byFaction ?? {}) as [Faction, number][])
    .sort((a, b) => b[1] - a[1])
    .map(([f, n]) => ({
      label: FACTION_NAMES[f],
      value: n,
      color: `var(--color-faction-${f})`,
    })),
)
const readout = computed(() => {
  const s = stats.value
  if (!s) return []
  return [
    { label: 'Cards (main + squad)', value: s.cardCount },
    { label: 'Average cost', value: s.averageCost === null ? '–' : s.averageCost.toFixed(2) },
    { label: 'Command icons', value: s.commandIcons },
    { label: 'Shield icons', value: s.shields },
    { label: 'Cards with shields', value: s.shieldCards },
  ]
})

const drawLines = computed(() => [
  ...deck.value.signatureSquad.map((l) => ({ quantity: l.quantity, card: l.card })),
  ...deck.value.cards.map((l) => ({ quantity: l.quantity, card: l.card })),
])
const setAside = computed(() =>
  [deck.value.warlord.slug, deck.value.pledge?.slug, deck.value.synapse?.slug].filter(
    (s): s is string => !!s,
  ),
)

useSeoMeta({
  title: () => `${deck.value.name}: statistics · Conquest Deckbuilder`,
  robots: () => (deck.value.visibility === 'published' ? undefined : 'noindex'),
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div class="flex items-center gap-4">
        <div class="w-14 shrink-0">
          <CardImage :slug="deck.warlord.slug" :name="deck.warlord.name" sizes="56px" />
        </div>
        <div>
          <p class="eyebrow">Advanced deck statistics</p>
          <h1 class="stencil text-3xl">{{ deck.name }}</h1>
          <p class="text-sm text-muted">{{ deck.warlord.name }} · {{ deck.format.name }} format</p>
        </div>
      </div>
      <UButton
        :to="`/decks/${deck.key}`"
        color="neutral"
        variant="outline"
        icon="i-fas-arrow-left"
        label="Back to the deck"
      />
    </header>

    <div v-if="stats" class="grid items-start gap-6 lg:grid-cols-3">
      <PlatePanel title="Cost curve" :rivets="false" class="lg:col-span-2" data-testid="cost-curve">
        <DeckStatBars
          :bars="costBars"
          title="Copies by printed cost"
          orientation="columns"
          unit="copies"
        />
        <p class="mt-2 text-xs text-dimmed">
          Copies by printed cost; cards without a cost are left out.
        </p>
      </PlatePanel>
      <PlatePanel title="Signature squad" :rivets="false">
        <ul class="flex flex-wrap gap-3">
          <li v-for="m in deck.signatureSquad" :key="m.card.slug">
            <CardThumbLink :slug="m.card.slug" :name="m.card.name" :quantity="m.quantity" />
          </li>
        </ul>
      </PlatePanel>
      <PlatePanel title="Card types" :rivets="false">
        <DeckStatBars :bars="typeBars" title="Cards by type" orientation="rows" />
      </PlatePanel>
      <PlatePanel title="Factions" :rivets="false">
        <DeckStatBars :bars="factionBars" title="Cards by faction" orientation="rows" />
      </PlatePanel>
      <CogitatorPanel title="Totals" :rows="readout" />
    </div>

    <PlatePanel title="Sample hand" eyebrow="Test draw" :rivets="false">
      <DeckSampleHand :lines="drawLines" :set-aside="setAside" :hand-size="handSize" />
    </PlatePanel>
  </div>
</template>
