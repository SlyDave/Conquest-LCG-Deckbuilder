<script setup lang="ts">
import type { z } from 'zod'
import type { Cycle, Pack } from '#shared/api/catalogue'
import { PACK_KIND_NAMES } from '#shared/domain'
import { releaseSections, unofficialTag } from '~/utils/card-filters'
import { copiesLabel } from '~/utils/collection'
import { cardImageSrcset, cardImageUrl, hasCardImage } from '~/utils/card-images'

type PackItem = z.infer<typeof Pack>

const [{ data: cycles, error, status, refresh }, { data: packs }] = await Promise.all([
  useFetch<{ items: z.infer<typeof Cycle>[] }>('/api/v1/cycles', { key: 'cycles' }),
  useFetch<{ items: PackItem[] }>('/api/v1/packs', { key: 'packs' }),
])

const { owned, loggedIn, load } = useCollection()
onMounted(() => {
  if (loggedIn.value) load().catch(() => undefined)
})
watch(loggedIn, (on) => {
  if (on) load().catch(() => undefined)
})

const packBySlug = computed(() => new Map((packs.value?.items ?? []).map((p) => [p.slug, p])))

const number = new Intl.NumberFormat('en-GB')

const sections = computed(() =>
  releaseSections(cycles.value?.items ?? []).map((section) => ({
    ...section,
    title: section.official
      ? 'Official releases'
      : `Unofficial releases (${section.cycles[0]?.source ?? 'fan-made'})`,
    blurb: section.official
      ? 'Published by Fantasy Flight Games between 2014 and 2016. Legal in every format.'
      : `Fan-made by ${section.cycles[0]?.source ?? 'the community'}, not Fantasy Flight Games. Legal in the Apoka and Anything Goes formats, not in FFG.`,
    cycles: section.cycles.map((cycle) => {
      const items = cycle.packs.flatMap((p) => {
        const pack = packBySlug.value.get(p.slug)
        return pack ? [pack] : []
      })
      return {
        ...cycle,
        items,
        cardCount: items.reduce((n, p) => n + p.cardCount, 0),
        ownedCount: owned.value ? items.filter((p) => owned.value![p.slug]).length : 0,
      }
    }),
  })),
)

const totals = computed(() => {
  const items = packs.value?.items ?? []
  return {
    packs: items.length,
    owned: owned.value ? items.filter((p) => owned.value![p.slug]).length : 0,
  }
})

function cycleKindLabel(items: PackItem[]): string {
  if (items.length === 1) return PACK_KIND_NAMES[items[0]!.kind]
  return `Cycle of ${items.length} ${items.every((p) => p.kind === 'war-pack') ? 'war packs' : 'packs'}`
}

useSeoMeta({
  title: 'Packs & cycles · Conquest Deckbuilder',
  description:
    'Every Warhammer 40,000: Conquest release: the Core Set, deluxe expansions and each cycle’s war packs, official and unofficial, with the cards in each box.',
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-8 pb-16 sm:px-6 lg:px-8">
    <header class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">The Munitorum manifest</p>
        <h1 class="stencil text-3xl sm:text-4xl">Packs &amp; cycles</h1>
        <p class="mt-2 max-w-prose text-muted">
          The Core Set, the deluxe expansions and every cycle of war packs. Open one to see the
          cards in the box and how many copies of each it holds.
        </p>
      </div>
      <div
        v-if="loggedIn"
        class="flex flex-wrap items-center gap-3"
        data-testid="collection-summary"
      >
        <span v-if="owned" class="font-mono text-sm text-muted"
          >You own {{ totals.owned }} of {{ totals.packs }} packs</span
        >
        <UButton
          to="/collection"
          icon="i-fas-box-open"
          label="Manage my collection"
          color="primary"
          variant="outline"
        />
      </div>
      <p v-else class="text-sm text-muted">
        <NuxtLink to="/sign-in?redirect=/collection" class="text-primary hover:underline"
          >Sign in</NuxtLink
        >
        to mark the packs you own.
      </p>
    </header>

    <PlatePanel v-if="error" title="Transmission lost" eyebrow="Cogitator fault">
      <p class="text-muted">The pack manifest could not be reached.</p>
      <UButton
        class="mt-4"
        icon="i-fas-rotate-left"
        label="Try again"
        color="neutral"
        variant="outline"
        @click="() => refresh()"
      />
    </PlatePanel>
    <div v-else-if="status === 'pending' && !cycles" class="grid place-items-center py-24">
      <ServoSkullLoader label="Reading the manifest…" />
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
            <p class="eyebrow">{{ section.label }}</p>
            <h2 :id="`section-${section.key}`" class="stencil text-2xl sm:text-3xl">
              {{ section.title }}
            </h2>
            <p class="mt-1 max-w-prose text-sm text-muted">{{ section.blurb }}</p>
          </div>
          <ReleaseBadge
            :cycle="{ official: section.official, source: section.cycles[0]?.source ?? null }"
          />
        </div>

        <div class="space-y-10">
          <section
            v-for="cycle in section.cycles"
            :key="cycle.slug"
            :aria-labelledby="`cycle-${cycle.slug}`"
            :data-cycle="cycle.slug"
          >
            <GiltDivider glyph="none" class="mb-2" />
            <div class="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 :id="`cycle-${cycle.slug}`" class="stencil text-xl sm:text-2xl">
                <ReleaseSymbol :cycle="cycle.slug" class="me-1 text-primary" />
                {{ cycle.name }}
                <span
                  v-if="!cycle.official"
                  class="text-base tracking-normal text-toned normal-case"
                >
                  {{ unofficialTag(cycle) }}</span
                >
              </h3>
              <p class="font-mono text-sm text-muted">
                {{ cycleKindLabel(cycle.items) }} · {{ number.format(cycle.cardCount) }} cards
                <template v-if="owned && cycle.items.length > 1">
                  · {{ cycle.ownedCount }}/{{ cycle.items.length }} owned</template
                >
              </p>
            </div>
            <ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <li v-for="pack in cycle.items" :key="pack.slug">
                <NuxtLink
                  :to="`/packs/${pack.slug}`"
                  class="pack-tile plate group flex h-full flex-col gap-2 p-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plasma-300"
                  :data-pack="pack.slug"
                >
                  <div class="flex items-center justify-between gap-2">
                    <UBadge
                      :label="PACK_KIND_NAMES[pack.kind]"
                      color="neutral"
                      variant="subtle"
                      size="sm"
                    />
                    <UBadge
                      v-if="owned?.[pack.slug]"
                      icon="i-fas-check"
                      :label="`Owned${owned[pack.slug]! > 1 ? ` ×${owned[pack.slug]}` : ''}`"
                      :aria-label="`Owned: ${copiesLabel(owned[pack.slug]!)}`"
                      color="success"
                      variant="subtle"
                      size="sm"
                      data-testid="owned-badge"
                    />
                  </div>
                  <span
                    class="stencil text-lg leading-tight text-highlighted group-hover:text-primary"
                    ><ReleaseSymbol
                      :cycle="pack.cycle.slug"
                      class="me-1.5 text-primary"
                      data-testid="pack-symbol"
                    />{{ pack.name }}</span
                  >
                  <img
                    v-if="hasCardImage(pack.slug, { kind: 'packs' })"
                    :src="cardImageUrl(pack.slug, { kind: 'packs' })!"
                    :srcset="cardImageSrcset(pack.slug, { kind: 'packs' })!"
                    sizes="(min-width: 1280px) 18rem, (min-width: 640px) 45vw, 90vw"
                    :alt="`${pack.name} box art`"
                    loading="lazy"
                    decoding="async"
                    class="my-1 h-44 w-full object-contain"
                    data-testid="pack-art"
                  />
                  <span class="mt-auto font-mono text-xs text-muted">
                    {{ pack.cardCount }} cards · {{ pack.copyCount }} in the box
                    <template v-if="pack.planetCount"> · {{ pack.planetCount }} planets</template>
                  </span>
                </NuxtLink>
              </li>
            </ul>
          </section>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.pack-tile {
  transition: transform 0.15s;
}
.pack-tile:hover {
  transform: translateY(-2px);
}
</style>
