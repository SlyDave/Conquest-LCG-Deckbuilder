<script setup lang="ts">
import type { DeckPage } from '#shared/api/decks'
import { FACTIONS, FACTION_SLUGS } from '~/utils/factions'

useSeoMeta({
  title: 'Conquest Deckbuilder',
  description:
    'Build, test and share decks for Warhammer 40,000: Conquest, the living card game. Browse every card, ban list and rules ruling.',
})

// Archive readout: live counts (three tiny requests: page size 1 returns just the total).
const { data: allCards } = useLazyFetch<{ total: number }>('/api/v1/cards', {
  key: 'home-card-count',
  query: { pageSize: 1 },
  pick: ['total'],
})
const { data: warlords } = useLazyFetch<{ total: number }>('/api/v1/cards', {
  key: 'home-warlord-count',
  query: { pageSize: 1, type: 'warlord' },
  pick: ['total'],
})
const { data: formats } = useLazyFetch<{ items: { slug: string; bannedCount: number }[] }>(
  '/api/v1/formats',
  { key: 'formats' },
)
const { data: latestDecks, status: latestStatus } = useLazyFetch<DeckPage>('/api/v1/decks', {
  key: 'home-latest-decks',
  query: { sort: 'published', pageSize: 6 },
})
const number = new Intl.NumberFormat('en-GB')
const archiveRows = computed(() => [
  { label: 'Factions', value: FACTION_SLUGS.filter((s) => s !== 'neutral').length },
  { label: 'Warlords', value: warlords.value ? number.format(warlords.value.total) : '…' },
  { label: 'Cards indexed', value: allCards.value ? number.format(allCards.value.total) : '…' },
  { label: 'Ban lists', value: formats.value ? formats.value.items.length : '…' },
  {
    label: 'Decks published',
    value: latestDecks.value ? number.format(latestDecks.value.total) : '…',
  },
])

const heroCards = [
  { slug: 'commander-shadowsun', name: 'Commander Shadowsun' },
  { slug: 'captain-cato-sicarius', name: 'Captain Cato Sicarius' },
  { slug: 'baharroth', name: 'Baharroth' },
]
</script>

<template>
  <div>
    <!-- Hero band -->
    <section
      class="hero metal-texture gilt-edge-b relative overflow-hidden"
      aria-labelledby="hero-title"
    >
      <div class="hero__glow" aria-hidden="true" />
      <div
        class="relative mx-auto grid max-w-(--ui-container) items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.4fr_1fr] lg:px-8 lg:py-24"
      >
        <div class="flex flex-col items-center text-center lg:items-start lg:text-start">
          <p class="eyebrow mb-5">Warhammer 40,000: Conquest · Living card game</p>
          <h1 id="hero-title" class="sr-only">Conquest Deckbuilder</h1>
          <AppWordmark size="xl" />
          <p class="mt-7 max-w-xl text-lg text-toned sm:text-xl">
            Muster your warlord, plan your planets and forge decks worthy of the Traxis sector.
            Browse every card, check the ban lists and share your lists with the community.
          </p>
          <div class="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <UButton
              to="/builder"
              size="xl"
              icon="i-fas-pen-to-square"
              label="Open the deck builder"
            />
            <UButton
              to="/cards"
              size="xl"
              color="neutral"
              variant="outline"
              icon="i-fas-layer-group"
              label="Browse cards"
            />
          </div>
          <div class="mt-6 flex flex-wrap justify-center gap-2 lg:justify-start">
            <PuritySeal label="Every card" size="sm" />
            <PuritySeal label="Errata & FAQ" glyph="cog" size="sm" />
          </div>
        </div>
        <div class="relative hidden h-[24rem] lg:block" aria-hidden="true">
          <div
            v-for="(card, i) in heroCards"
            :key="card.slug"
            class="hero-card absolute top-1/2 left-1/2 w-44 xl:w-48"
            :style="{ '--i': i - 1 }"
          >
            <CardImage :slug="card.slug" :name="card.name" eager sizes="192px" />
          </div>
        </div>
      </div>
    </section>

    <div class="mx-auto max-w-(--ui-container) space-y-14 px-4 pt-12 sm:px-6 lg:px-8">
      <!-- Latest published decks -->
      <section aria-labelledby="latest-decks">
        <div class="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <p class="eyebrow">From the community</p>
            <h2 id="latest-decks" class="stencil text-2xl sm:text-3xl">Latest published decks</h2>
          </div>
          <UButton
            to="/decks"
            color="neutral"
            variant="ghost"
            trailing-icon="i-fas-arrow-right"
            label="All decks"
          />
        </div>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <PlatePanel
            title="Deck archive"
            eyebrow="Fresh from the forge"
            data-testid="latest-decks"
          >
            <ul
              v-if="!latestDecks && latestStatus !== 'error'"
              class="divide-y divide-(--rule-soft)"
            >
              <li v-for="n in 3" :key="n" class="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                <USkeleton class="h-12 w-9 shrink-0 rounded-(--ui-radius)" />
                <div class="flex-1 space-y-2">
                  <USkeleton class="h-3.5 w-2/3" />
                  <USkeleton class="h-3 w-1/3" />
                </div>
              </li>
            </ul>
            <ul
              v-else-if="latestDecks?.items.length"
              class="-my-3 grid divide-(--rule-soft) sm:grid-cols-2 sm:gap-x-6"
            >
              <li
                v-for="deck in latestDecks.items"
                :key="deck.key"
                class="border-b border-(--rule-soft) last:border-b-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
              >
                <DeckRow :deck="deck" compact />
              </li>
            </ul>
            <p v-else class="text-sm text-muted">
              No decks have been published yet.
              <NuxtLink to="/builder" class="text-primary hover:underline">Be the first.</NuxtLink>
            </p>
          </PlatePanel>
          <CogitatorPanel title="Archive status" :rows="archiveRows">
            <p class="mt-4 opacity-80">&gt; Deck uplink established.</p>
            <p class="opacity-60">&gt; Receiving transmissions from the Traxis sector.</p>
          </CogitatorPanel>
        </div>
      </section>

      <GiltDivider />

      <!-- Browse by faction -->
      <section aria-labelledby="browse-faction">
        <p class="eyebrow">Choose your allegiance</p>
        <h2 id="browse-faction" class="stencil mb-5 text-2xl sm:text-3xl">Browse by faction</h2>
        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <li v-for="slug in FACTION_SLUGS" :key="slug">
            <NuxtLink
              :to="{ path: '/cards', query: { faction: slug } }"
              class="faction-tile plate group flex h-full items-center gap-3 p-3 sm:flex-col sm:items-start sm:p-4"
              :style="{ '--faction': FACTIONS[slug].color }"
            >
              <span
                class="faction-tile__badge bevel grid size-11 shrink-0 place-items-center rounded-(--ui-radius) sm:size-14"
                :style="{ color: FACTIONS[slug].onColor }"
              >
                <FactionGlyph :faction="slug" decorative class="size-6 sm:size-8" />
              </span>
              <span
                class="font-display text-sm tracking-wider uppercase text-highlighted sm:text-base"
                >{{ FACTIONS[slug].name }}</span
              >
            </NuxtLink>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.hero {
  background-image:
    var(--tex-hex), var(--tex-scratches), var(--tex-brushed),
    linear-gradient(180deg, rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.45)), var(--tex-noise);
}
html:not(.dark) .hero {
  background-image:
    linear-gradient(180deg, rgb(255 255 255 / 0.35), rgb(165 127 83 / 0.12)), var(--tex-noise);
}
.hero__glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(34rem 22rem at 78% 50%, rgb(159 232 255 / 0.28), transparent 70%),
    radial-gradient(10rem 8rem at 78% 50%, rgb(240 250 255 / 0.14), transparent 70%),
    radial-gradient(60rem 30rem at 15% 110%, rgb(189 182 159 / 0.1), transparent 70%);
  pointer-events: none;
}
html:not(.dark) .hero__glow {
  background: radial-gradient(34rem 22rem at 78% 50%, rgb(47 109 181 / 0.14), transparent 70%);
}
.hero-card {
  transform: translate(-50%, -50%) translateX(calc(var(--i) * 8rem)) rotate(calc(var(--i) * 7deg))
    translateY(calc(var(--i) * var(--i) * 1.2rem));
  z-index: calc(2 - var(--i) * var(--i));
  filter: drop-shadow(0 14px 18px rgb(0 0 0 / 0.6));
}
.faction-tile {
  transition:
    transform 0.15s ease,
    border-color 0.15s ease,
    box-shadow 0.15s ease;
  border-top: 3px solid var(--faction);
}
.faction-tile:hover,
.faction-tile:focus-visible {
  transform: translateY(-2px);
  border-color: var(--faction);
}
.faction-tile__badge {
  background:
    linear-gradient(180deg, rgb(255 255 255 / 0.18), transparent 60%, rgb(0 0 0 / 0.25)),
    var(--faction);
}
</style>
