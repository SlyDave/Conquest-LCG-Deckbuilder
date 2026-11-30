<script setup lang="ts">
import type { FormatSummary } from '#shared/api/catalogue'
import type { FormatSlug } from '#shared/rules/formats'
import type { z } from 'zod'
import { FORMAT_GUIDES } from '~/utils/format-guides'
import {
  parseRulesTab,
  RULES_TABS,
  rulesFormats,
  type RulesFormat,
  type RulesTab,
} from '~/utils/rules-formats'

/**
 * Rules FAQ: the deck-construction rules for each format in its own tab (shared rules are repeated
 * in each), plus a comparison tab. Everything comes from the shared rules engine and the formats
 * API, so it cannot drift from the validator. Individual rulings live on each card's page.
 */
const route = useRoute()
const router = useRouter()

// Ban counts and live settings; the shared engine supplies the same policy if this fails.
const { data } = await useFetch<{ items: z.infer<typeof FormatSummary>[] }>('/api/v1/formats', {
  key: 'formats',
})
const formats = computed(() => rulesFormats(data.value?.items ?? []))
const formatBySlug = (slug: unknown): RulesFormat =>
  formats.value.find((f) => f.slug === slug) ?? formats.value[0]!

const tab = computed<RulesTab>({
  get: () => parseRulesTab(route.query.format),
  set: (value) => {
    const format = parseRulesTab(value)
    if (format === parseRulesTab(route.query.format) && route.query.format) return
    router.replace({ query: { ...route.query, format }, hash: '' })
  },
})

const tabItems = computed(() =>
  RULES_TABS.map((slug) => {
    if (slug === 'compare') {
      return { label: 'Compare', value: slug, icon: 'i-fas-table-list', slot: 'compare' as const }
    }
    const f = formatBySlug(slug)
    return {
      label: f.name,
      value: slug,
      icon: FORMAT_GUIDES[slug]?.icon ?? 'i-fas-scale-balanced',
      badge: f.officialOnly ? 'Official' : 'Unofficial',
      slot: 'format' as const,
    }
  }),
)

const tabLabel = computed(() =>
  tab.value === 'compare'
    ? 'format comparison'
    : `${formatBySlug(tab.value as FormatSlug).name} format`,
)

useSeoMeta({
  title: () => `Rules FAQ & deck building (${tabLabel.value}) · Conquest Deckbuilder`,
  description:
    'How to build a legal Warhammer 40,000: Conquest deck in the FFG, Apoka and Anything Goes formats: signature squads, the Alignment wheel, loyal cards, Tyranid and Necron rules, pledges, warlord exceptions and how the formats differ.',
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-8 pb-16 sm:px-6 lg:px-8">
    <header class="mb-8 max-w-3xl">
      <p class="eyebrow">Codex of construction</p>
      <h1 class="stencil text-3xl sm:text-4xl">Rules FAQ &amp; deck building</h1>
      <p class="mt-3 text-lg text-toned">
        Everything the deck builder checks, in plain English, for each format. Pick your format
        below, or compare all three. Rulings for individual cards and planets are on each card’s
        page; the
        <NuxtLink to="/rulings" class="text-primary hover:underline">rulings index</NuxtLink>
        lists them all.
      </p>
    </header>

    <UTabs
      v-model="tab"
      :items="tabItems"
      variant="link"
      :ui="{ list: 'mb-8 overflow-x-auto', trigger: 'shrink-0' }"
      data-testid="rules-tabs"
    >
      <template #format="{ item }">
        <RulesFormatPanel :format="formatBySlug(item.value)" />
      </template>
      <template #compare>
        <RulesCompareTable :formats="formats" />
      </template>
    </UTabs>
  </div>
</template>
