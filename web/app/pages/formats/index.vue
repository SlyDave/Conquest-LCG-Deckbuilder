<script setup lang="ts">
import type { FormatSummary } from '#shared/api/catalogue'
import type { z } from 'zod'
import { ABOUT_APOKA, FORMAT_GUIDES } from '~/utils/format-guides'

type Format = z.infer<typeof FormatSummary>

const { data, error, refresh } = await useFetch<{ items: Format[] }>('/api/v1/formats', {
  key: 'formats',
})
const formats = computed(() =>
  (data.value?.items ?? []).map((f) => ({ ...f, guide: FORMAT_GUIDES[f.slug] ?? null })),
)

useSeoMeta({
  title: 'Formats & ban lists · Conquest Deckbuilder',
  description:
    'The three ways to play Warhammer 40,000: Conquest today (FFG, Apoka and Anything Goes), which packs each allows, and the Apoka ban list.',
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-8 pb-16 sm:px-6 lg:px-8">
    <header class="mb-8 max-w-3xl">
      <p class="eyebrow">Rules of engagement</p>
      <h1 class="stencil text-3xl sm:text-4xl">Formats &amp; ban lists</h1>
      <p class="mt-3 text-lg text-toned">
        A format decides which cards you may use, which are banned and which errata apply. Every
        deck on this site is checked against one of three.
      </p>
    </header>

    <PlatePanel v-if="error" title="Transmission lost" eyebrow="Cogitator fault">
      <p class="text-muted">The format registry could not be reached.</p>
      <UButton
        class="mt-4"
        icon="i-fas-rotate-left"
        label="Try again"
        color="neutral"
        variant="outline"
        @click="() => refresh()"
      />
    </PlatePanel>

    <ul v-else class="grid gap-6 md:grid-cols-3" data-testid="format-list">
      <li v-for="f in formats" :key="f.slug" class="flex">
        <NuxtLink
          :to="`/formats/${f.slug}`"
          class="group plate metal-texture rivets flex w-full flex-col p-6 transition-[box-shadow] hover:plasma-glow focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <div class="flex items-start justify-between gap-3">
            <UIcon :name="f.guide?.icon ?? 'i-fas-scale-balanced'" class="size-8 text-gilt-400" />
            <UBadge v-if="f.isDefault" color="secondary" variant="solid" size="sm">Default</UBadge>
          </div>
          <h2 class="stencil mt-4 text-2xl group-hover:text-primary">{{ f.name }}</h2>
          <p class="mt-2 flex-1 text-toned">{{ f.guide?.tagline ?? f.description }}</p>
          <dl class="mt-5 grid grid-cols-2 gap-2 border-t border-(--rule-soft) pt-4 text-sm">
            <dt class="text-muted">Banned cards</dt>
            <dd class="text-end font-mono text-highlighted">{{ f.bannedCount }}</dd>
            <dt class="text-muted">Card pool</dt>
            <dd class="text-end text-highlighted">
              {{ f.rules?.allowedPacks ? 'FFG only' : 'All cards' }}
            </dd>
          </dl>
          <span
            class="mt-5 inline-flex items-center gap-2 text-sm font-semibold tracking-wider text-primary uppercase"
          >
            Packs and ban list <UIcon name="i-fas-arrow-right" class="size-3.5" />
          </span>
        </NuxtLink>
      </li>
    </ul>

    <div class="mt-12 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <PlatePanel title="Who are Apoka?" eyebrow="The game goes on">
        <div class="space-y-3 text-toned">
          <p v-for="(p, i) in ABOUT_APOKA" :key="i">{{ p }}</p>
        </div>
      </PlatePanel>
      <PlatePanel title="Which should I play?" eyebrow="Field advice">
        <ul class="space-y-3 text-toned" data-testid="format-advice">
          <li>
            <strong class="text-highlighted">New or returning?</strong> Play
            <NuxtLink to="/formats/apoka" class="text-primary hover:underline">Apoka</NuxtLink>: it
            is what most events and online games use.
          </li>
          <li>
            <strong class="text-highlighted">Only own the official boxes?</strong> Play
            <NuxtLink to="/formats/ffg" class="text-primary hover:underline">FFG</NuxtLink>: it
            keeps to them.
          </li>
          <li>
            <strong class="text-highlighted">Casual night with friends?</strong> Try
            <NuxtLink to="/formats/anything-goes" class="text-primary hover:underline"
              >Anything Goes</NuxtLink
            >.
          </li>
        </ul>
        <template #footer>
          <NuxtLink to="/rules" class="inline-flex items-center gap-2 text-sm text-primary">
            <UIcon name="i-fas-gavel" class="size-4" /> Deck-building rules and the alignment wheel
          </NuxtLink>
        </template>
      </PlatePanel>
    </div>
  </div>
</template>
