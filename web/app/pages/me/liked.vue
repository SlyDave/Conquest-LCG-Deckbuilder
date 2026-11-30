<script setup lang="ts">
import type { DeckPage } from '#shared/api/decks'

definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'Liked decks · Conquest Deckbuilder', robots: 'noindex' })

const PAGE_SIZE = 20
const page = ref(1)
const { data, status, error, refresh } = await useFetch<DeckPage>('/api/v1/me/liked-decks', {
  key: 'liked-decks',
  query: computed(() => ({ page: page.value, pageSize: PAGE_SIZE, sort: 'published' })),
})
const total = computed(() => data.value?.total ?? 0)
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 pt-8 sm:px-6 lg:px-8">
    <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Your favourites</p>
        <h1 class="stencil text-3xl sm:text-4xl">Liked decks</h1>
      </div>
      <UButton to="/me/decks" color="neutral" variant="ghost" icon="i-fas-book" label="My decks" />
    </header>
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
      <ServoSkullLoader />
    </div>
    <PlatePanel v-else-if="total === 0" title="Nothing liked yet" eyebrow="No favourites">
      <p class="text-muted">Like a published deck and it will be kept here.</p>
      <UButton to="/decks" class="mt-4" icon="i-fas-book" label="Browse decks" />
    </PlatePanel>
    <template v-else>
      <ul class="divide-y divide-(--rule-soft)">
        <li v-for="deck in data?.items ?? []" :key="deck.key"><DeckRow :deck="deck" /></li>
      </ul>
      <div v-if="total > PAGE_SIZE" class="mt-8 flex justify-center">
        <UPagination v-model:page="page" :items-per-page="PAGE_SIZE" :total="total" />
      </div>
    </template>
  </div>
</template>
