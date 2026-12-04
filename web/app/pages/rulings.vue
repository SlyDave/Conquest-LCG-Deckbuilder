<script setup lang="ts">
import type { RulingsIndex, RulingsIndexEntry } from '#shared/api/rulings'
import { CARD_TYPE_LABELS } from '~/utils/card-meta'

/** Every card and planet with official FAQ entries or clarifications, linked to its rulings. */
const { data, error, status, refresh } = await useFetch<RulingsIndex>('/api/v1/rulings', {
  key: 'rulings-index',
})

const KINDS = [
  { label: 'All', value: 'all' },
  { label: 'Cards', value: 'card' },
  { label: 'Planets', value: 'planet' },
] as const
type Kind = (typeof KINDS)[number]['value']
const kind = ref<Kind>('all')
const q = ref('')

const items = computed<RulingsIndexEntry[]>(() => {
  const needle = q.value.trim().toLowerCase()
  return (data.value?.items ?? []).filter(
    (i) =>
      (kind.value === 'all' || i.kind === kind.value) &&
      (!needle || i.name.toLowerCase().includes(needle)),
  )
})
const counts = computed(() => {
  const all = data.value?.items ?? []
  return {
    all: all.length,
    card: all.filter((i) => i.kind === 'card').length,
    planet: all.filter((i) => i.kind === 'planet').length,
  }
})

const linkTo = (i: RulingsIndexEntry) =>
  `/${i.kind === 'card' ? 'cards' : 'planets'}/${encodeURIComponent(i.slug)}#rulings`
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

useSeoMeta({
  title: 'Card rulings · Conquest Deckbuilder',
  description:
    'Every Warhammer 40,000: Conquest card and planet with official FAQ entries or clarifications.',
})
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 pt-8 pb-16 sm:px-6 lg:px-8">
    <header class="mb-6">
      <p class="eyebrow">Codex of rulings</p>
      <h1 class="stencil text-3xl sm:text-4xl">Card rulings</h1>
      <p class="mt-3 text-toned">
        Cards and planets with official FAQ entries or clarifications. Each links to its rulings.
        <template v-if="data">
          {{ plural(data.totals.faqs, 'FAQ entry', 'FAQ entries') }} and
          {{ plural(data.totals.clarifications, 'clarification', 'clarifications') }} in all.
        </template>
      </p>
      <p class="mt-2 text-sm">
        <NuxtLink to="/rules" class="text-primary hover:underline"
          >Deck-building rules and the Alignment wheel</NuxtLink
        >
      </p>
    </header>

    <div class="mb-4 flex flex-wrap items-center gap-3 border-b border-(--rule-soft) pb-3">
      <div class="flex" role="group" aria-label="Show">
        <UButton
          v-for="(k, i) in KINDS"
          :key="k.value"
          size="sm"
          :color="kind === k.value ? 'primary' : 'neutral'"
          :variant="kind === k.value ? 'solid' : 'outline'"
          :label="`${k.label} (${counts[k.value]})`"
          :aria-pressed="kind === k.value ? 'true' : 'false'"
          :class="[i > 0 ? 'rounded-s-none' : '', i < KINDS.length - 1 ? 'rounded-e-none' : '']"
          :data-testid="`kind-${k.value}`"
          @click="kind = k.value"
        />
      </div>
      <UInput
        v-model="q"
        type="search"
        size="sm"
        icon="i-fas-magnifying-glass"
        placeholder="Filter by name"
        aria-label="Filter rulings by name"
        class="ms-auto w-full sm:w-64"
      />
    </div>

    <PlatePanel v-if="error" title="Transmission lost" :rivets="false">
      <UButton
        icon="i-fas-rotate-left"
        label="Try again"
        color="neutral"
        variant="outline"
        @click="() => refresh()"
      />
    </PlatePanel>
    <div v-else-if="status === 'pending' && !data" class="grid place-items-center py-20">
      <ServoSkullLoader label="Consulting the codex…" />
    </div>
    <p v-else-if="items.length === 0" class="py-10 text-center text-muted">Nothing matches.</p>
    <ul v-else class="divide-y divide-(--rule-soft)" data-testid="rulings-list">
      <li v-for="i in items" :key="`${i.kind}-${i.slug}`">
        <NuxtLink
          :to="linkTo(i)"
          class="group flex items-center gap-3 py-3 focus-visible:outline-2 focus-visible:outline-plasma-300"
        >
          <FactionGlyph v-if="i.faction" :faction="i.faction" class="size-5 shrink-0" />
          <UIcon
            v-else
            name="i-fas-earth-europe"
            class="size-5 shrink-0 text-gilt-400"
            aria-label="Planet"
          />
          <span class="min-w-0 flex-1">
            <span class="font-semibold text-highlighted group-hover:text-primary">{{
              i.name
            }}</span>
            <span class="ms-2 text-sm text-muted">{{
              i.type ? CARD_TYPE_LABELS[i.type] : 'Planet'
            }}</span>
          </span>
          <span class="flex shrink-0 flex-wrap justify-end gap-1.5">
            <UBadge
              v-if="i.faqCount"
              color="primary"
              variant="subtle"
              :label="plural(i.faqCount, 'FAQ', 'FAQs')"
            />
            <UBadge
              v-if="i.clarificationCount"
              color="neutral"
              variant="subtle"
              :label="plural(i.clarificationCount, 'clarification', 'clarifications')"
            />
          </span>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>
