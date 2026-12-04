<script setup lang="ts">
import type { PlanetSummary } from '#shared/api/planets'
import { unofficialTag } from '~/utils/card-filters'
import { STAT_HELP } from '~/utils/stat-help'

const { data, error, status, refresh } = await useFetch<{ items: PlanetSummary[] }>(
  '/api/v1/planets',
  { key: 'planets' },
)

// The API lists planets in cycle release order, then by name. Official FFG planets come first,
// then each unofficial source's, so it is always clear which is which.
const sections = computed(() => {
  const groups: { cycle: PlanetSummary['cycle']; planets: PlanetSummary[] }[] = []
  for (const planet of data.value?.items ?? []) {
    const last = groups.at(-1)
    if (last?.cycle.slug === planet.cycle.slug) last.planets.push(planet)
    else groups.push({ cycle: planet.cycle, planets: [planet] })
  }
  const out: {
    key: string
    title: string
    eyebrow: string
    blurb: string
    official: boolean
    source: string | null
    groups: typeof groups
    count: number
  }[] = []
  const official = groups.filter((g) => g.cycle.official)
  if (official.length) {
    out.push({
      key: 'official',
      title: 'Official planets',
      eyebrow: 'Fantasy Flight Games',
      blurb: 'Published by Fantasy Flight Games. Legal in every format.',
      official: true,
      source: null,
      groups: official,
      count: 0,
    })
  }
  for (const source of new Set(
    groups.filter((g) => !g.cycle.official).map((g) => g.cycle.source),
  )) {
    out.push({
      key: `unofficial-${source ?? 'other'}`,
      title: `Unofficial planets (${source ?? 'fan-made'})`,
      eyebrow: `Unofficial – ${source ?? 'community'}`,
      blurb: `Fan-made by ${source ?? 'the community'}, not Fantasy Flight Games. Legal in the Apoka and Anything Goes formats, not in FFG.`,
      official: false,
      source,
      groups: groups.filter((g) => !g.cycle.official && g.cycle.source === source),
      count: 0,
    })
  }
  for (const section of out) {
    section.count = section.groups.reduce((n, g) => n + g.planets.length, 0)
  }
  return out
})

useSeoMeta({
  title: 'Planets · Conquest Deckbuilder',
  description:
    'Every planet card in Warhammer 40,000: Conquest: official Fantasy Flight Games planets and unofficial Apoka ones, grouped by cycle.',
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-8 sm:px-6 lg:px-8">
    <header class="mb-8">
      <p class="eyebrow">The Traxis sector and beyond</p>
      <h1 class="stencil text-3xl sm:text-4xl">Planets</h1>
    </header>

    <PlatePanel v-if="error" title="Transmission lost" eyebrow="Cogitator fault">
      <p class="text-muted">The planet survey could not be reached.</p>
      <UButton
        class="mt-4"
        icon="i-fas-rotate-left"
        label="Try again"
        color="neutral"
        variant="outline"
        @click="() => refresh()"
      />
    </PlatePanel>
    <div v-else-if="status === 'pending' && !data" class="grid place-items-center py-24">
      <ServoSkullLoader label="Surveying the sector…" />
    </div>

    <div v-else class="space-y-16">
      <section
        v-for="section in sections"
        :key="section.key"
        :aria-labelledby="`section-${section.key}`"
        :data-section="section.key"
      >
        <div
          class="mb-8 flex flex-wrap items-end justify-between gap-3 border-b-2 pb-3"
          :class="section.official ? 'border-gilt-400/60' : 'border-(--ui-secondary)/60'"
        >
          <div>
            <p class="eyebrow">{{ section.eyebrow }}</p>
            <h2 :id="`section-${section.key}`" class="stencil text-2xl sm:text-3xl">
              {{ section.title }}
            </h2>
            <p class="mt-1 max-w-prose text-sm text-muted">{{ section.blurb }}</p>
          </div>
          <div class="flex items-center gap-3">
            <span class="font-mono text-sm text-muted">{{ section.count }} planets</span>
            <ReleaseBadge :cycle="{ official: section.official, source: section.source }" />
          </div>
        </div>
        <div class="space-y-12">
          <section
            v-for="g in section.groups"
            :key="g.cycle.slug"
            :aria-labelledby="`cycle-${g.cycle.slug}`"
          >
            <GiltDivider glyph="none" class="mb-2" />
            <h3 :id="`cycle-${g.cycle.slug}`" class="stencil mb-5 text-xl sm:text-2xl">
              {{ g.cycle.name }}
              <span
                v-if="!g.cycle.official"
                class="text-base tracking-normal text-toned normal-case"
              >
                {{ unofficialTag(g.cycle) }}</span
              >
              <span class="ms-2 font-mono text-sm tracking-normal text-muted normal-case"
                >{{ g.planets.length }} planets</span
              >
            </h3>
            <ul
              class="grid grid-cols-1 gap-x-5 gap-y-7 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
            >
              <li v-for="p in g.planets" :key="p.slug">
                <NuxtLink
                  :to="`/planets/${p.slug}`"
                  class="group block rounded-(--ui-radius) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plasma-300"
                >
                  <PlanetImage
                    :slug="p.slug"
                    :name="p.name"
                    class="transition-transform duration-150 group-hover:-translate-y-1"
                    sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 100vw"
                  />
                  <div class="mt-2 flex items-center justify-between gap-2">
                    <span class="font-semibold text-highlighted group-hover:text-primary">{{
                      p.name
                    }}</span>
                    <span class="flex items-center gap-1 text-gilt-400">
                      <HelpTip
                        v-if="p.icons.material"
                        :text="STAT_HELP.material"
                        :focusable="false"
                      >
                        <GameSymbol name="material" label="Material" class="size-4" />
                      </HelpTip>
                      <HelpTip
                        v-if="p.icons.technology"
                        :text="STAT_HELP.technology"
                        :focusable="false"
                      >
                        <GameSymbol name="technology" label="Technology" class="size-4" />
                      </HelpTip>
                      <HelpTip
                        v-if="p.icons.strongpoint"
                        :text="STAT_HELP.strongpoint"
                        :focusable="false"
                      >
                        <GameSymbol name="strongpoint" label="Strongpoint" class="size-4" />
                      </HelpTip>
                    </span>
                  </div>
                </NuxtLink>
              </li>
            </ul>
          </section>
        </div>
      </section>
    </div>
  </div>
</template>
