<script setup lang="ts">
import type { PlanetSummary } from '#shared/api/planets'

const { data, error, status, refresh } = await useFetch<{ items: PlanetSummary[] }>(
  '/api/v1/planets',
  { key: 'planets' },
)

// The API lists planets in cycle release order, then by name.
const groups = computed(() => {
  const out: { cycle: PlanetSummary['cycle']; planets: PlanetSummary[] }[] = []
  for (const planet of data.value?.items ?? []) {
    const last = out.at(-1)
    if (last?.cycle.slug === planet.cycle.slug) last.planets.push(planet)
    else out.push({ cycle: planet.cycle, planets: [planet] })
  }
  return out
})

useSeoMeta({
  title: 'Planets · Conquest Deckbuilder',
  description: 'Every planet card in Warhammer 40,000: Conquest, grouped by cycle.',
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

    <div v-else class="space-y-12">
      <section v-for="g in groups" :key="g.cycle.slug" :aria-labelledby="`cycle-${g.cycle.slug}`">
        <GiltDivider glyph="none" class="mb-2" />
        <h2 :id="`cycle-${g.cycle.slug}`" class="stencil mb-5 text-xl sm:text-2xl">
          {{ g.cycle.name }}
          <span class="ms-2 font-mono text-sm tracking-normal text-muted normal-case"
            >{{ g.planets.length }} planets</span
          >
        </h2>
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
                  <GameSymbol
                    v-if="p.icons.material"
                    name="material"
                    label="Material"
                    class="size-4"
                  />
                  <GameSymbol
                    v-if="p.icons.technology"
                    name="technology"
                    label="Technology"
                    class="size-4"
                  />
                  <GameSymbol
                    v-if="p.icons.strongpoint"
                    name="strongpoint"
                    label="Strongpoint"
                    class="size-4"
                  />
                </span>
              </div>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
