<script setup lang="ts">
import { FACTION_RULES } from '#shared/rules/warlordRules'
import { FORMAT_GUIDES } from '~/utils/format-guides'
import {
  ORIGIN_LABELS,
  banListText,
  cardPoolText,
  errataText,
  pledgeExceptions,
  pledgesAllowed,
  warlordExceptions,
  type RulesFormat,
} from '~/utils/rules-formats'

/**
 * One format's deck-building rules. Rules shared by every format are repeated in each tab, so a
 * player only ever needs to read the tab for the format they play.
 */
const props = defineProps<{ format: RulesFormat }>()

const f = computed(() => props.format)
const guide = computed(() => FORMAT_GUIDES[f.value.slug] ?? null)
const warlords = computed(() => warlordExceptions(f.value))
const pledges = computed(() => pledgeExceptions(f.value))
const hasPledges = computed(() => pledgesAllowed(f.value))
const tyranids = FACTION_RULES.tyranids
const necrons = FACTION_RULES.necrons
const id = (section: string) => `${f.value.slug}-${section}`

const toc = computed(() => [
  { id: id('deck'), label: 'Building a deck' },
  { id: id('wheel'), label: 'Allies and the Alignment wheel' },
  { id: id('loyalty'), label: 'Loyal, signature and neutral cards' },
  { id: id('tyranids-necrons'), label: 'Tyranids and Necrons' },
  { id: id('pledges'), label: 'Pledges' },
  { id: id('exceptions'), label: 'Warlord exceptions' },
  { id: id('bans'), label: 'Card pool, bans and errata' },
  { id: id('rulings'), label: 'Card rulings' },
])

const poolFacts = computed(() => [
  { label: 'Card pool', value: cardPoolText(f.value) },
  { label: 'Ban list', value: banListText(f.value) },
  { label: 'Errata', value: errataText(f.value) },
])
</script>

<template>
  <div class="grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]" :data-format="f.slug">
    <nav :aria-label="`On this page: ${f.name}`" class="hidden lg:block">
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
      <div class="plate metal-texture flex flex-wrap items-start gap-x-6 gap-y-3 p-5">
        <UIcon :name="guide?.icon ?? 'i-fas-scale-balanced'" class="size-9 text-gilt-400" />
        <div class="min-w-0 flex-1">
          <h2 class="stencil flex flex-wrap items-center gap-2 text-2xl">
            {{ f.name }}
            <UBadge
              :color="f.officialOnly ? 'primary' : 'neutral'"
              variant="subtle"
              size="sm"
              data-testid="format-origin"
              >{{
                f.officialOnly ? 'Official FFG cards only' : 'Official FFG + unofficial Apoka cards'
              }}</UBadge
            >
            <UBadge v-if="f.isDefault" color="secondary" variant="solid" size="sm">Default</UBadge>
          </h2>
          <p class="mt-1 text-toned">{{ guide?.tagline }}</p>
        </div>
        <UButton
          :to="`/formats/${f.slug}`"
          icon="i-fas-arrow-right"
          trailing
          :label="`${f.name} packs and ban list`"
          color="neutral"
          variant="outline"
          size="sm"
        />
      </div>

      <section :id="id('deck')" :aria-labelledby="id('deck-h')" class="scroll-mt-24">
        <h2 :id="id('deck-h')" class="stencil mb-4 text-2xl">Building a deck</h2>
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
            <p class="text-4xl">{{ f.minimumDeckSize }}+</p>
            <p class="mt-1 text-xs tracking-[0.2em] uppercase">Cards in the deck</p>
          </CogitatorPanel>
          <CogitatorPanel :flicker="false" class="text-center">
            <p class="text-4xl">≤{{ f.maxCopies }}</p>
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
            <strong>{{ f.minimumDeckSize }} cards</strong>, signature squad included.
          </li>
          <li>
            Include <strong>no more than {{ f.maxCopies }} copies</strong> of any card by title. The
            signature squad is exempt; a few cards set their own limit.
          </li>
          <li>
            Optionally choose <strong>one allied faction</strong> from the two next to yours on the
            Alignment wheel.
          </li>
          <li v-if="f.officialOnly">
            Use <strong>official FFG cards only</strong>: nothing from Apoka’s fan-made packs.
          </li>
        </ol>
      </section>

      <section :id="id('wheel')" :aria-labelledby="id('wheel-h')" class="scroll-mt-24">
        <h2 :id="id('wheel-h')" class="stencil mb-4 text-2xl">Allies and the Alignment wheel</h2>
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
              Space Marines, for example, may ally with Astra Militarum or Tau, but never with Orks
              or Chaos.
            </p>
            <p>
              Only <strong class="text-highlighted">common</strong> cards may come from your ally:
              loyal and signature cards are for their own faction’s warlords only.
            </p>
            <p>Tyranids and Necrons are not on the wheel and cannot take an ally; see below.</p>
          </div>
        </div>
      </section>

      <section :id="id('loyalty')" :aria-labelledby="id('loyalty-h')" class="scroll-mt-24">
        <h2 :id="id('loyalty-h')" class="stencil mb-4 text-2xl">
          Loyal, signature and neutral cards
        </h2>
        <div class="grid gap-4 md:grid-cols-3">
          <PlatePanel title="Common" :rivets="false">
            <p class="text-toned">
              May be used by decks of their faction and by decks that take that faction as an ally.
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

      <section :id="id('tyranids-necrons')" :aria-labelledby="id('tn-h')" class="scroll-mt-24">
        <h2 :id="id('tn-h')" class="stencil mb-4 text-2xl">Tyranids and Necrons</h2>
        <div class="grid gap-4 md:grid-cols-2">
          <PlatePanel :rivets="false">
            <template #header><FactionChip faction="tyranids" /></template>
            <ul class="rules-list">
              <li>No allied faction.</li>
              <li>Neutral cards only if they are not units (attachments, events, supports).</li>
              <li>
                Exactly <strong>one synapse unit</strong>, chosen at deck building. It is kept apart
                from the deck and does not count towards the {{ f.minimumDeckSize }}.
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

      <section
        :id="id('pledges')"
        :aria-labelledby="id('pledges-h')"
        class="scroll-mt-24"
        data-testid="pledges"
      >
        <h2 :id="id('pledges-h')" class="stencil mb-4 text-2xl">Pledges</h2>
        <template v-if="hasPledges">
          <ul class="rules-list">
            <li>A deck may include <strong>one pledge</strong>. It is optional.</li>
            <li>The pledge is set aside at the start of the game rather than shuffled in.</li>
            <li>
              It
              <strong>{{ f.pledgeCountsTowardsMinimum ? 'counts' : 'does not count' }}</strong>
              towards the {{ f.minimumDeckSize }}-card minimum.
            </li>
            <li>Every pledge is an Apoka card, so pledges are unofficial.</li>
          </ul>
          <div v-for="p in pledges" :key="p.slug" class="mt-5 flex flex-wrap items-start gap-5">
            <CardThumbLink :slug="p.slug" :name="p.name" />
            <blockquote class="max-w-xl flex-1 border-s-2 border-gilt-500 ps-4 text-toned">
              <RulesText :text="p.text" />
              <footer class="mt-1 text-sm text-muted">
                {{ p.name }}, {{ p.pack }} ({{ ORIGIN_LABELS[p.origin] }})
              </footer>
            </blockquote>
          </div>
        </template>
        <UAlert
          v-else
          color="neutral"
          variant="subtle"
          icon="i-fas-ban"
          title="No pledges in this format"
          description="Pledges are a fan-made Apoka mechanic: every pledge card comes from an unofficial Apoka pack, so none are legal here."
        />
      </section>

      <section :id="id('exceptions')" :aria-labelledby="id('exceptions-h')" class="scroll-mt-24">
        <h2 :id="id('exceptions-h')" class="stencil mb-2 text-2xl">Warlord exceptions</h2>
        <p class="mb-5 text-toned">
          Some warlords change the rules above. The deck builder applies each of these
          automatically.
          <template v-if="f.officialOnly">
            Only the official FFG warlords are listed: the others are Apoka cards.
          </template>
        </p>
        <ul class="grid gap-5 xl:grid-cols-2" data-testid="warlord-exceptions">
          <li
            v-for="w in warlords"
            :key="w.slug"
            class="plate metal-texture flex gap-4 p-4"
            :data-origin="w.origin"
          >
            <CardThumbLink :slug="w.slug" :name="w.name" />
            <div class="min-w-0 text-toned">
              <p class="font-display text-lg text-highlighted">{{ w.name }}</p>
              <p class="text-xs tracking-wider text-muted uppercase">
                {{ w.pack }} · {{ ORIGIN_LABELS[w.origin] }}
              </p>
              <RulesText :text="w.text" class="mt-2" />
              <p v-if="w.noPledge && hasPledges" class="mt-2 text-sm text-muted">
                Cannot take a pledge.
              </p>
            </div>
          </li>
        </ul>
      </section>

      <section :id="id('bans')" :aria-labelledby="id('bans-h')" class="scroll-mt-24">
        <h2 :id="id('bans-h')" class="stencil mb-4 text-2xl">Card pool, bans and errata</h2>
        <dl class="grid gap-4 md:grid-cols-3" data-testid="pool-facts">
          <div v-for="fact in poolFacts" :key="fact.label" class="plate metal-texture p-4">
            <dt class="eyebrow">{{ fact.label }}</dt>
            <dd class="mt-1 text-highlighted">{{ fact.value }}</dd>
          </div>
        </dl>
        <p v-if="guide?.banNote" class="mt-4 text-sm text-toned">{{ guide.banNote }}</p>
      </section>

      <section :id="id('rulings')" :aria-labelledby="id('rulings-h')" class="scroll-mt-24">
        <h2 :id="id('rulings-h')" class="stencil mb-4 text-2xl">Card rulings</h2>
        <PlatePanel :rivets="false">
          <p class="text-toned">
            Official FAQ entries, Apoka clarifications and errata are listed on each card’s and
            planet’s own page, along with rulings on other cards that mention it. The rulings index
            lists every card and planet that has any.
            <template v-if="f.errata === 'none'">
              In {{ f.name }}, errata are not used: play every card as printed.
            </template>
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
