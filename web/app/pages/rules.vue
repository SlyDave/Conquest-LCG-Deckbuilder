<script setup lang="ts">
import { CORE_CONSTRUCTION } from '#shared/rules/formats'
import { FACTION_RULES, PLEDGE_RULES, WARLORD_RULES } from '#shared/rules/warlordRules'

/**
 * Rules FAQ landing page: a summary of the deck-construction rules (driven by the shared rules
 * engine's data, so it cannot drift from the validator) and the Alignment wheel. Individual
 * rulings live on each card's page.
 */

// Names for the cards whose text changes deck building (the rules engine stores slugs).
const CARD_NAMES: Record<string, string> = {
  'commander-starblaze': 'Commander Starblaze',
  'farseer-tadheris': 'Farseer Tadheris',
  gorzod: 'Gorzod',
  'kariaq-dreadking': 'Kariaq Dreadking',
  yvraine: 'Yvraine',
  'holy-crusade': 'Holy Crusade',
}
const nameOf = (slug: string) =>
  CARD_NAMES[slug] ??
  slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

const warlordExceptions = Object.entries(WARLORD_RULES).map(([slug, rule]) => ({
  slug,
  name: nameOf(slug),
  text: rule.cardText,
  noPledge: rule.pledgeAllowed === false,
}))
const pledgeExceptions = Object.entries(PLEDGE_RULES).map(([slug, rule]) => ({
  slug,
  name: nameOf(slug),
  text: rule.cardText,
}))
const tyranids = FACTION_RULES.tyranids
const necrons = FACTION_RULES.necrons

const toc = [
  { id: 'deck', label: 'Building a deck' },
  { id: 'wheel', label: 'Allies and the Alignment wheel' },
  { id: 'loyalty', label: 'Loyal, signature and neutral cards' },
  { id: 'tyranids-necrons', label: 'Tyranids and Necrons' },
  { id: 'pledges', label: 'Pledges' },
  { id: 'exceptions', label: 'Warlord exceptions' },
  { id: 'rulings', label: 'Card rulings' },
]

useSeoMeta({
  title: 'Rules FAQ & deck building · Conquest Deckbuilder',
  description:
    'How to build a legal Warhammer 40,000: Conquest deck: signature squads, the Alignment wheel, loyal cards, Tyranid and Necron rules, pledges and warlord exceptions.',
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-8 pb-16 sm:px-6 lg:px-8">
    <header class="mb-8 max-w-3xl">
      <p class="eyebrow">Codex of construction</p>
      <h1 class="stencil text-3xl sm:text-4xl">Rules FAQ &amp; deck building</h1>
      <p class="mt-3 text-lg text-toned">
        Everything the deck builder checks, in plain English. Rulings for individual cards and
        planets are on each card’s page; the
        <NuxtLink to="/rulings" class="text-primary hover:underline">rulings index</NuxtLink>
        lists them all.
      </p>
    </header>

    <div class="grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <nav aria-label="On this page" class="hidden lg:block">
        <div class="sticky top-[calc(var(--ui-header-height)+1.5rem)]">
          <p class="eyebrow mb-3">On this page</p>
          <ul class="space-y-2 border-s border-(--rule-soft) ps-4 text-sm">
            <li v-for="t in toc" :key="t.id">
              <a :href="`#${t.id}`" class="text-toned hover:text-primary">{{ t.label }}</a>
            </li>
          </ul>
        </div>
      </nav>

      <div class="min-w-0 space-y-12">
        <section id="deck" aria-labelledby="deck-h" class="scroll-mt-24">
          <h2 id="deck-h" class="stencil mb-4 text-2xl">Building a deck</h2>
          <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CogitatorPanel :flicker="false" class="text-center">
              <p class="text-4xl">1</p>
              <p class="mt-1 text-xs tracking-[0.2em] uppercase">Warlord</p>
            </CogitatorPanel>
            <CogitatorPanel :flicker="false" class="text-center">
              <p class="text-4xl">8</p>
              <p class="mt-1 text-xs tracking-[0.2em] uppercase">Signature squad</p>
            </CogitatorPanel>
            <CogitatorPanel :flicker="false" class="text-center">
              <p class="text-4xl">{{ CORE_CONSTRUCTION.minimumDeckSize }}+</p>
              <p class="mt-1 text-xs tracking-[0.2em] uppercase">Cards in the deck</p>
            </CogitatorPanel>
            <CogitatorPanel :flicker="false" class="text-center">
              <p class="text-4xl">≤{{ CORE_CONSTRUCTION.maxCopies }}</p>
              <p class="mt-1 text-xs tracking-[0.2em] uppercase">Copies per card</p>
            </CogitatorPanel>
          </div>
          <ol class="rules-list mt-6">
            <li>
              Choose <strong>one warlord</strong>. Its faction is your deck’s faction. The warlord
              starts in play and is not part of the deck.
            </li>
            <li>
              Add the warlord’s <strong>signature squad</strong>: the eight signature cards printed
              for it, in exactly the quantities listed. No other deck may use them.
            </li>
            <li>
              The deck must contain at least
              <strong>{{ CORE_CONSTRUCTION.minimumDeckSize }} cards</strong>, signature squad
              included.
            </li>
            <li>
              Include <strong>no more than {{ CORE_CONSTRUCTION.maxCopies }} copies</strong> of any
              card by title. The signature squad is exempt; a few cards set their own limit.
            </li>
            <li>
              Optionally choose <strong>one allied faction</strong> from the two next to yours on
              the Alignment wheel.
            </li>
          </ol>
        </section>

        <section id="wheel" aria-labelledby="wheel-h" class="scroll-mt-24">
          <h2 id="wheel-h" class="stencil mb-4 text-2xl">Allies and the Alignment wheel</h2>
          <div class="grid items-center gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <PlatePanel as="div" :padded="true">
              <FormatsAlignmentWheel />
            </PlatePanel>
            <div class="space-y-3 text-toned">
              <p>
                The seven factions of the Traxis sector sit in a ring. A deck may include cards from
                <strong class="text-highlighted">one</strong> allied faction, and that ally must be
                one of the two factions <em>next to</em> its warlord’s faction.
              </p>
              <p>
                Space Marines, for example, may ally with Astra Militarum or Tau, but never with
                Orks or Chaos.
              </p>
              <p>
                Only <strong class="text-highlighted">common</strong> cards may come from your ally:
                loyal and signature cards are for their own faction’s warlords only.
              </p>
              <p>Tyranids and Necrons are not on the wheel and cannot take an ally; see below.</p>
            </div>
          </div>
        </section>

        <section id="loyalty" aria-labelledby="loyalty-h" class="scroll-mt-24">
          <h2 id="loyalty-h" class="stencil mb-4 text-2xl">Loyal, signature and neutral cards</h2>
          <div class="grid gap-4 md:grid-cols-3">
            <PlatePanel title="Common" :rivets="false">
              <p class="text-toned">
                May be used by decks of their faction and by decks that take that faction as an
                ally.
              </p>
            </PlatePanel>
            <PlatePanel :rivets="false">
              <template #header>
                <PuritySeal label="Loyal" size="sm" />
              </template>
              <p class="text-toned">
                Only for decks whose warlord is of the card’s faction. Never available to allies.
              </p>
            </PlatePanel>
            <PlatePanel :rivets="false">
              <template #header>
                <PuritySeal label="Signature" size="sm" glyph="cog" />
              </template>
              <p class="text-toned">
                Belong to one warlord’s signature squad and can only be used with that warlord.
              </p>
            </PlatePanel>
          </div>
          <p class="mt-4 text-toned">
            <FactionChip faction="neutral" size="sm" class="me-1 align-middle" />
            Neutral cards may be included in any deck, except where a faction’s own rules restrict
            them (Tyranids).
          </p>
        </section>

        <section id="tyranids-necrons" aria-labelledby="tn-h" class="scroll-mt-24">
          <h2 id="tn-h" class="stencil mb-4 text-2xl">Tyranids and Necrons</h2>
          <div class="grid gap-4 md:grid-cols-2">
            <PlatePanel :rivets="false">
              <template #header><FactionChip faction="tyranids" /></template>
              <ul class="rules-list">
                <li>No allied faction.</li>
                <li>Neutral cards only if they are not units (attachments, events, supports).</li>
                <li>
                  Exactly <strong>one synapse unit</strong>, chosen at deck building. It is kept
                  apart from the deck and does not count towards the
                  {{ CORE_CONSTRUCTION.minimumDeckSize }}.
                </li>
              </ul>
              <p v-if="tyranids" class="mt-3 text-sm text-muted">{{ tyranids.cardText }}</p>
            </PlatePanel>
            <PlatePanel :rivets="false">
              <template #header><FactionChip faction="necrons" /></template>
              <ul class="rules-list">
                <li>No allied faction.</li>
                <li>
                  May include <strong>common army units</strong> from any faction on the Alignment
                  wheel.
                </li>
                <li>Neutral cards of any type.</li>
              </ul>
              <p v-if="necrons" class="mt-3 text-sm text-muted">{{ necrons.cardText }}</p>
            </PlatePanel>
          </div>
        </section>

        <section id="pledges" aria-labelledby="pledges-h" class="scroll-mt-24">
          <h2 id="pledges-h" class="stencil mb-4 text-2xl">Pledges</h2>
          <ul class="rules-list">
            <li>A deck may include <strong>one pledge</strong>. It is optional.</li>
            <li>The pledge is set aside at the start of the game rather than shuffled in.</li>
            <li>
              It
              <strong>{{
                CORE_CONSTRUCTION.pledgeCountsTowardsMinimum ? 'counts' : 'does not count'
              }}</strong>
              towards the {{ CORE_CONSTRUCTION.minimumDeckSize }}-card minimum.
            </li>
          </ul>
          <div
            v-for="p in pledgeExceptions"
            :key="p.slug"
            class="mt-5 flex flex-wrap items-start gap-5"
          >
            <CardThumbLink :slug="p.slug" :name="p.name" />
            <blockquote class="max-w-xl flex-1 border-s-2 border-gilt-500 ps-4 text-toned">
              <RulesText :text="p.text" />
              <footer class="mt-1 text-sm text-muted">{{ p.name }}</footer>
            </blockquote>
          </div>
        </section>

        <section id="exceptions" aria-labelledby="exceptions-h" class="scroll-mt-24">
          <h2 id="exceptions-h" class="stencil mb-2 text-2xl">Warlord exceptions</h2>
          <p class="mb-5 text-toned">
            Some warlords change the rules above. The deck builder applies each of these
            automatically.
          </p>
          <ul class="grid gap-5 xl:grid-cols-2" data-testid="warlord-exceptions">
            <li
              v-for="w in warlordExceptions"
              :key="w.slug"
              class="plate metal-texture flex gap-4 p-4"
            >
              <CardThumbLink :slug="w.slug" :name="w.name" />
              <div class="min-w-0 text-toned">
                <p class="font-display text-lg text-highlighted">{{ w.name }}</p>
                <RulesText :text="w.text" class="mt-1" />
                <p v-if="w.noPledge" class="mt-2 text-sm text-muted">Cannot take a pledge.</p>
              </div>
            </li>
          </ul>
        </section>

        <section id="rulings" aria-labelledby="rulings-h" class="scroll-mt-24">
          <h2 id="rulings-h" class="stencil mb-4 text-2xl">Card rulings</h2>
          <PlatePanel :rivets="false">
            <p class="text-toned">
              Official FAQ entries, Apoka clarifications and errata are listed on each card’s and
              planet’s own page, along with rulings on other cards that mention it. The rulings
              index lists every card and planet that has any.
            </p>
            <div class="mt-4 flex flex-wrap gap-3">
              <UButton
                to="/rulings"
                icon="i-fas-gavel"
                label="Rulings index"
                data-testid="rulings-index-link"
              />
              <UButton
                to="/cards"
                icon="i-fas-magnifying-glass"
                label="Search cards"
                color="neutral"
                variant="outline"
              />
              <UButton
                to="/planets"
                icon="i-fas-earth-europe"
                label="Browse planets"
                color="neutral"
                variant="outline"
              />
              <UButton
                to="/formats"
                icon="i-fas-scale-balanced"
                label="Formats & ban lists"
                color="neutral"
                variant="outline"
              />
            </div>
          </PlatePanel>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rules-list {
  list-style: none;
  padding: 0;
  display: grid;
  gap: 0.6rem;
  color: var(--ui-text-toned);
}
.rules-list li {
  position: relative;
  padding-inline-start: 1.4rem;
}
.rules-list li::before {
  content: '';
  position: absolute;
  inset-inline-start: 0.2rem;
  top: 0.55em;
  width: 0.45rem;
  height: 0.45rem;
  transform: rotate(45deg);
  background: var(--color-gilt-400);
}
.rules-list strong {
  color: var(--ui-text-highlighted);
}
</style>
