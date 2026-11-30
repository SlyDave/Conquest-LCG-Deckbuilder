<script setup lang="ts">
import type { DeckSummary } from '#shared/api/decks'
import { fetchAllDecks } from '~/composables/useAllDecks'

definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'My decks · Conquest Deckbuilder', robots: 'noindex' })

const fetcher = import.meta.server ? useRequestFetch() : $fetch
const { data, status, error, refresh } = await useAsyncData('my-decks', () =>
  fetchAllDecks('/api/v1/me/decks', { sort: 'updated' }, fetcher as typeof $fetch),
)

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Published', value: 'published' },
  { label: 'Private', value: 'private' },
] as const
type Filter = (typeof FILTERS)[number]['value']
const filter = ref<Filter>('all')
const q = ref('')

const decks = computed<DeckSummary[]>(() => {
  const needle = q.value.trim().toLowerCase()
  return (data.value ?? []).filter(
    (d) =>
      (filter.value === 'all' ||
        (filter.value === 'published'
          ? d.visibility === 'published'
          : d.visibility !== 'published')) &&
      (!needle ||
        d.name.toLowerCase().includes(needle) ||
        d.warlord.name.toLowerCase().includes(needle)),
  )
})
const counts = computed(() => ({
  all: data.value?.length ?? 0,
  published: data.value?.filter((d) => d.visibility === 'published').length ?? 0,
  private: data.value?.filter((d) => d.visibility !== 'published').length ?? 0,
}))
const { user } = useUser()
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 pt-8 sm:px-6 lg:px-8">
    <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Your armoury</p>
        <h1 class="stencil text-3xl sm:text-4xl">My decks</h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <UButton
          to="/me/liked"
          color="neutral"
          variant="ghost"
          icon="i-fas-heart"
          label="Liked decks"
        />
        <BuilderImportDialog />
        <UButton to="/builder" icon="i-fas-plus" label="New deck" />
      </div>
    </header>

    <div class="mb-4 flex flex-wrap items-center gap-3 border-b border-(--rule-soft) pb-3">
      <div class="flex" role="group" aria-label="Show">
        <UButton
          v-for="(f, i) in FILTERS"
          :key="f.value"
          size="sm"
          :color="filter === f.value ? 'primary' : 'neutral'"
          :variant="filter === f.value ? 'solid' : 'outline'"
          :label="`${f.label} (${counts[f.value]})`"
          :aria-pressed="filter === f.value ? 'true' : 'false'"
          :class="[i > 0 ? 'rounded-s-none' : '', i < FILTERS.length - 1 ? 'rounded-e-none' : '']"
          :data-testid="`filter-${f.value}`"
          @click="filter = f.value"
        />
      </div>
      <UInput
        v-model="q"
        type="search"
        size="sm"
        icon="i-fas-magnifying-glass"
        placeholder="Filter by name or warlord"
        aria-label="Filter my decks"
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
      <ServoSkullLoader label="Opening the armoury…" />
    </div>
    <PlatePanel v-else-if="counts.all === 0" title="No decks yet" eyebrow="Empty armoury">
      <p class="text-muted">
        Choose a warlord and start building, or import a list from elsewhere.
      </p>
      <div class="mt-4 flex gap-2">
        <UButton to="/builder" icon="i-fas-pen-to-square" label="Build a deck" />
        <BuilderImportDialog />
      </div>
    </PlatePanel>
    <p v-else-if="decks.length === 0" class="py-10 text-center text-muted">No deck matches.</p>
    <ul v-else class="divide-y divide-(--rule-soft)" data-testid="my-deck-list">
      <li v-for="deck in decks" :key="deck.key" class="flex items-center gap-2">
        <DeckRow :deck="deck" :show-owner="false" show-visibility class="flex-1" />
        <UButton
          :to="`/builder/${deck.key}`"
          size="sm"
          color="neutral"
          variant="ghost"
          icon="i-fas-pen-to-square"
          :aria-label="`Edit ${deck.name}`"
          class="relative z-10"
        />
      </li>
    </ul>
    <p v-if="user" class="mt-6 text-sm text-muted">
      Your public profile:
      <NuxtLink
        :to="`/users/${encodeURIComponent(user.username)}`"
        class="text-primary hover:underline"
        >/users/{{ user.username }}</NuxtLink
      >
    </p>
  </div>
</template>
