<script setup lang="ts">
import type { z } from 'zod'
import type { Cycle, FormatDetail, FormatSummary, Pack } from '#shared/api/catalogue'
import { FFG_CYCLES } from '#shared/rules/formats'
import {
  BAN_MODE_LABELS,
  ERRATA_LABELS,
  FORMAT_GUIDES,
  type FormatGuide,
} from '~/utils/format-guides'

type Detail = z.infer<typeof FormatDetail>

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))

const { data: format, error } = await useFetch<Detail>(
  () => `/api/v1/formats/${encodeURIComponent(slug.value)}`,
  { key: `format-${slug.value}` },
)
if (error.value || !format.value) {
  const status = error.value?.statusCode ?? 404
  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? 'Format not found' : 'The format registry could not be reached',
    fatal: true,
  })
}
const [{ data: cycles }, { data: packs }, { data: allFormats }] = await Promise.all([
  useFetch<{ items: z.infer<typeof Cycle>[] }>('/api/v1/cycles', { key: 'cycles' }),
  useFetch<{ items: z.infer<typeof Pack>[] }>('/api/v1/packs', { key: 'packs' }),
  useFetch<{ items: z.infer<typeof FormatSummary>[] }>('/api/v1/formats', { key: 'formats' }),
])

const f = computed(() => format.value!)
const guide = computed<FormatGuide | null>(() => FORMAT_GUIDES[f.value.slug] ?? null)

const officialPacks = computed(
  () => new Set((packs.value?.items ?? []).filter((p) => p.official).map((p) => p.slug)),
)
/** Allowed packs, from the format's rules; FFG falls back to the official flag. */
const allowed = computed<Set<string> | null>(() => {
  const list = f.value.rules?.allowedPacks
  if (list) return new Set(list)
  if (!f.value.rules && f.value.slug === 'ffg') return officialPacks.value
  return null
})
const cycleGroups = computed(() =>
  (cycles.value?.items ?? []).map((cycle) => {
    const legal = cycle.packs.filter((p) => !allowed.value || allowed.value.has(p.slug))
    return {
      ...cycle,
      official: FFG_CYCLES.has(cycle.slug),
      legal,
      excluded: cycle.packs.length - legal.length,
    }
  }),
)
const legalCycles = computed(() => cycleGroups.value.filter((c) => c.legal.length > 0))
const excludedCycles = computed(() => cycleGroups.value.filter((c) => c.legal.length === 0))
const legalPackCount = computed(() => legalCycles.value.reduce((n, c) => n + c.legal.length, 0))

const banGroups = computed(() => {
  const groups = new Map<string, Detail['banned']>()
  for (const entry of f.value.banned) {
    const key = entry.category ?? ''
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }
  return [...groups.entries()].map(([category, entries]) => ({
    category,
    entries: [...entries].sort((a, b) => a.card.name.localeCompare(b.card.name, 'en-GB')),
  }))
})

const facts = computed(() => {
  const r = f.value.rules
  const rows = [
    { label: 'Packs', value: allowed.value ? `${legalPackCount.value}` : 'All' },
    { label: 'Banned', value: f.value.banned.length },
  ]
  if (r) {
    rows.push(
      { label: 'Bans', value: BAN_MODE_LABELS[r.banMode] ?? r.banMode },
      { label: 'Errata', value: ERRATA_LABELS[r.errata] ?? r.errata },
      { label: 'Deck size', value: `${r.minimumDeckSize}+ cards` },
      { label: 'Copies', value: `Up to ${r.maxCopies}` },
      { label: 'Pledge in count', value: r.pledgeCountsTowardsMinimum ? 'Yes' : 'No' },
    )
  }
  return rows
})

const otherFormats = computed(() => allFormats.value?.items ?? [])

useSeoMeta({
  title: () => `${f.value.name} format · Conquest Deckbuilder`,
  description: () =>
    `${guide.value?.tagline ?? f.value.description ?? ''} Allowed packs and ban list for the ${f.value.name} format of Warhammer 40,000: Conquest.`,
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-6 pb-16 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-5 text-sm">
      <ol class="flex flex-wrap items-center gap-1.5 text-muted">
        <li><NuxtLink to="/formats" class="hover:text-highlighted">Formats</NuxtLink></li>
        <li aria-hidden="true"><UIcon name="i-fas-chevron-right" class="size-2.5" /></li>
        <li aria-current="page" class="text-toned">{{ f.name }}</li>
      </ol>
    </nav>

    <nav aria-label="Formats" class="mb-8">
      <ul class="bevel-inset inline-flex flex-wrap gap-1 rounded-(--ui-radius) bg-muted p-1">
        <li v-for="o in otherFormats" :key="o.slug">
          <NuxtLink
            :to="`/formats/${o.slug}`"
            class="block rounded-(--ui-radius) px-3 py-1.5 text-sm font-semibold tracking-wider uppercase"
            :class="
              o.slug === f.slug
                ? 'bevel bg-ultramarine-600 text-white'
                : 'text-toned hover:text-highlighted'
            "
            :aria-current="o.slug === f.slug ? 'page' : undefined"
            >{{ o.name }}</NuxtLink
          >
        </li>
      </ul>
    </nav>

    <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <header>
        <p class="eyebrow">Format</p>
        <h1 class="stencil flex flex-wrap items-center gap-3 text-3xl sm:text-5xl">
          {{ f.name }}
          <UBadge v-if="f.isDefault" color="secondary" variant="solid">Default</UBadge>
        </h1>
        <p class="mt-3 text-lg text-highlighted sm:text-xl">
          {{ guide?.tagline ?? f.description }}
        </p>
        <div class="mt-4 max-w-3xl space-y-3 text-toned">
          <p v-for="(p, i) in guide?.body ?? []" :key="i">{{ p }}</p>
        </div>
      </header>
      <CogitatorPanel title="Format parameters" :rows="facts" :flicker="false" class="self-start" />
    </div>

    <section class="mt-12" aria-labelledby="ban-heading">
      <GiltDivider glyph="skull" class="mb-3" />
      <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 id="ban-heading" class="stencil text-2xl">
          Ban list
          <span class="ms-2 font-mono text-sm tracking-normal text-muted normal-case"
            >{{ f.banned.length }} cards</span
          >
        </h2>
      </div>
      <UAlert
        v-if="guide?.banNote && f.banned.length"
        class="mb-6"
        color="warning"
        variant="subtle"
        icon="i-fas-triangle-exclamation"
        :description="guide.banNote"
      />
      <p v-if="!f.banned.length" class="text-toned" data-testid="no-bans">
        No cards are banned in {{ f.name }}.
        <template v-if="f.slug === 'anything-goes'">
          You may agree to use the
          <NuxtLink to="/formats/apoka" class="text-primary hover:underline"
            >Apoka ban list</NuxtLink
          >
          if you like.
        </template>
      </p>
      <div v-for="g in banGroups" :key="g.category" class="mb-8">
        <h3 v-if="g.category" class="mb-3 font-display text-lg">{{ g.category }}</h3>
        <ul class="flex flex-wrap gap-x-4 gap-y-6" data-testid="ban-list">
          <li v-for="e in g.entries" :key="e.card.slug">
            <CardThumbLink :slug="e.card.slug" :name="e.card.name" />
          </li>
        </ul>
      </div>
    </section>

    <section class="mt-12" aria-labelledby="packs-heading">
      <GiltDivider glyph="cog" class="mb-3" />
      <h2 id="packs-heading" class="stencil mb-2 text-2xl">
        Legal packs
        <span class="ms-2 font-mono text-sm tracking-normal text-muted normal-case"
          >{{ legalPackCount }} packs in {{ legalCycles.length }} cycles</span
        >
      </h2>
      <p class="mb-6 text-toned">
        <template v-if="allowed">Only these packs are legal in {{ f.name }}.</template>
        <template v-else>Every pack is legal in {{ f.name }}, official and fan-made.</template>
      </p>
      <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <PlatePanel
          v-for="c in legalCycles"
          :key="c.slug"
          :title="c.name"
          :eyebrow="c.official ? 'Fantasy Flight Games' : 'Apoka'"
          :rivets="false"
        >
          <ul class="space-y-1.5 text-sm">
            <li v-for="p in c.legal" :key="p.slug" class="flex items-center gap-2">
              <UIcon name="i-fas-check" class="size-3.5 shrink-0 text-success" />
              <NuxtLink
                :to="{ path: '/cards', query: { pack: p.slug } }"
                class="text-toned hover:text-primary"
                >{{ p.name }}</NuxtLink
              >
            </li>
          </ul>
        </PlatePanel>
      </div>
      <p v-if="excludedCycles.length" class="mt-6 text-sm text-muted">
        <UIcon name="i-fas-ban" class="me-1 size-3.5 align-[-0.15em]" />
        Not legal: {{ excludedCycles.map((c) => c.name).join(', ') }}.
      </p>
    </section>
  </div>
</template>
