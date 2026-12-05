<script setup lang="ts">
import type { CardFacets } from '#shared/api/cards'
import { CARD_TYPES, LOYALTIES } from '#shared/domain'
import type { FormatSlug } from '#shared/rules'
import { CARD_TYPE_LABELS, LOYALTY_LABELS, keywordLabel } from '~/utils/card-meta'
import {
  FORMAT_FILTER_LABELS,
  formatAvailability,
  normaliseRelease,
  restrictToFormat,
  type FilterFormat,
  type ReleaseCycle,
  type ReleaseSelection,
} from '~/utils/card-filters'
import {
  STAT_KEYS,
  activeFilterCount,
  type CardSearchState,
  type StatKey,
} from '~/utils/card-search'
import { FACTION_SLUGS } from '~/utils/factions'
import { keywordHelp, traitHelp } from '~/utils/keyword-glossary'
import { TOOLTIP_UI } from '~/utils/stat-help'

/** The card search filters. Emits partial state changes; the page writes them to the URL. */
const props = defineProps<{
  state: CardSearchState
  cycles: ReleaseCycle[] | null | undefined
  facets: CardFacets | null | undefined
  formats?: FilterFormat[] | null
  /** The deck builder: the format comes from the deck and cannot be changed here. */
  lockedFormat?: FormatSlug | null
  /** Hide the "Filters" heading (the slide-over has its own title). */
  bare?: boolean
}>()
const emit = defineEmits<{ update: [patch: Partial<CardSearchState>]; reset: [] }>()

type ListKey = 'faction' | 'type' | 'loyalty'
function toggle<K extends ListKey>(key: K, value: CardSearchState[K][number]) {
  const current = props.state[key] as string[]
  const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
  emit('update', { [key]: next } as Partial<CardSearchState>)
}

// Format: limits the card pool, so filters outside it are disabled and cleared.
const formatSlug = computed(() => props.lockedFormat ?? props.state.format)
const format = computed(() => props.formats?.find((f) => f.slug === formatSlug.value) ?? null)
const availability = computed(() => formatAvailability(format.value))
const formatItems = computed(() => [
  { label: 'Any format', value: 'any' },
  ...(props.formats ?? []).map((f) => ({
    label: FORMAT_FILTER_LABELS[f.slug] ?? f.name,
    value: f.slug,
  })),
])
const formatModel = computed({
  get: () => formatSlug.value ?? 'any',
  set: (value: string) => {
    const next = props.formats?.find((f) => f.slug === value) ?? null
    emit('update', {
      format: next?.slug ?? null,
      ...restrictToFormat(props.state, props.cycles ?? [], next),
    })
  },
})

const release = computed<ReleaseSelection>(() =>
  normaliseRelease(props.cycles ?? [], { cycle: props.state.cycle, pack: props.state.pack }),
)
function setRelease(selection: ReleaseSelection) {
  emit('update', { cycle: selection.cycle, pack: selection.pack })
}

// Traits and keywords: only those the other filters leave any card with, plus any chosen.
const number = new Intl.NumberFormat('en-GB')
const countLabel = (count: number, total: number) =>
  count === total ? number.format(total) : `${number.format(count)} of ${number.format(total)}`
const traitItems = computed(() =>
  (props.facets?.traits ?? [])
    .filter((t) => t.count > 0 || props.state.trait.includes(t.name))
    .map((t) => ({
      label: t.name,
      value: t.name,
      count: countLabel(t.count, t.total),
      help: traitHelp(t.name, { total: t.total, mentions: t.mentions }),
    })),
)
const keywordItems = computed(() =>
  (props.facets?.keywords ?? [])
    .filter((k) => k.count > 0 || props.state.keyword.includes(k.keyword))
    .map((k) => ({
      label: keywordLabel(k.keyword),
      value: k.keyword,
      count: countLabel(k.count, k.total),
      help: keywordHelp(k.keyword),
    })),
)
const traitModel = computed({
  get: () => props.state.trait,
  set: (trait: string[]) => emit('update', { trait }),
})
const keywordModel = computed({
  get: () => props.state.keyword,
  set: (keyword: string[]) => emit('update', { keyword }),
})

const STAT_META: Record<StatKey, { label: string; icon?: string }> = {
  cost: { label: 'Cost' },
  command: { label: 'Command', icon: 'i-fas-flag' },
  attack: { label: 'Attack', icon: 'i-fas-swords' },
  health: { label: 'Hit points', icon: 'i-fas-heart' },
  shields: { label: 'Shields', icon: 'i-fas-shield' },
}

function setRange(key: StatKey, bound: 'min' | 'max', event: Event) {
  const raw = (event.target as HTMLInputElement).value.trim()
  const n = raw === '' ? null : Math.max(0, Math.min(999, Math.trunc(Number(raw))))
  const value = n === null || Number.isNaN(n) ? null : n
  if (props.state.ranges[key][bound] === value) return
  emit('update', {
    ranges: { ...props.state.ranges, [key]: { ...props.state.ranges[key], [bound]: value } },
  })
}

const pledgeOnly = computed({
  get: () => props.state.isPledge === true,
  set: (on: boolean) => emit('update', { isPledge: on ? true : null }),
})
const uniqueOnly = computed({
  get: () => props.state.unique === true,
  set: (on: boolean) => emit('update', { unique: on ? true : null }),
})

// Collection: only for signed-in users, whose owned packs the API looks up.
const { loggedIn } = useUser()
const ownedItems = [
  { label: 'Any card', value: 'any' },
  { label: 'Cards I own', value: 'owned' },
  { label: 'Cards I’m missing', value: 'missing' },
]
const ownedModel = computed({
  get: () => (props.state.owned === null ? 'any' : props.state.owned ? 'owned' : 'missing'),
  set: (value: string) =>
    emit('update', { owned: value === 'owned' ? true : value === 'missing' ? false : null }),
})

const activeCount = computed(() => activeFilterCount(props.state))
const ids = { faction: useId(), type: useId(), loyalty: useId(), stats: useId() }
const formatDescription = computed(() =>
  props.lockedFormat
    ? 'Set by the deck. Change it in the deck’s settings.'
    : (format.value?.description ?? 'Every card, official and unofficial.'),
)
</script>

<template>
  <div class="space-y-6 text-sm" data-testid="card-filters">
    <div
      v-if="!props.bare || activeCount > 0"
      class="flex items-center gap-2"
      :class="props.bare ? 'justify-end' : 'justify-between'"
    >
      <p v-if="!props.bare" class="eyebrow">Filters</p>
      <UButton
        v-if="activeCount > 0"
        size="xs"
        color="neutral"
        variant="ghost"
        icon="i-fas-rotate-left"
        label="Clear all"
        @click="emit('reset')"
      />
    </div>

    <UFormField
      label="Format"
      :description="formatDescription"
      :ui="{ label: 'filter-label', description: 'text-xs', container: 'mt-2' }"
    >
      <USelect
        v-model="formatModel"
        :items="formatItems"
        :disabled="!!props.lockedFormat"
        :loading="!props.formats"
        class="w-full"
        data-testid="format-filter"
      />
    </UFormField>

    <fieldset :aria-labelledby="ids.faction">
      <legend :id="ids.faction" class="filter-legend">Faction</legend>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="slug in FACTION_SLUGS"
          :key="slug"
          type="button"
          class="faction-toggle rounded-(--ui-radius)"
          :aria-pressed="props.state.faction.includes(slug) ? 'true' : 'false'"
          :data-faction="slug"
          @click="toggle('faction', slug)"
        >
          <FactionChip :faction="slug" size="sm" />
        </button>
      </div>
    </fieldset>

    <fieldset :aria-labelledby="ids.type">
      <legend :id="ids.type" class="filter-legend">Card type</legend>
      <div class="flex flex-wrap gap-1.5">
        <UButton
          v-for="type in CARD_TYPES"
          :key="type"
          size="xs"
          :color="props.state.type.includes(type) ? 'primary' : 'neutral'"
          :variant="props.state.type.includes(type) ? 'solid' : 'outline'"
          :aria-pressed="props.state.type.includes(type) ? 'true' : 'false'"
          :label="CARD_TYPE_LABELS[type]"
          @click="toggle('type', type)"
        />
      </div>
    </fieldset>

    <fieldset :aria-labelledby="ids.loyalty">
      <legend :id="ids.loyalty" class="filter-legend">Loyalty</legend>
      <div class="flex flex-wrap gap-1.5">
        <UButton
          v-for="loyalty in LOYALTIES"
          :key="loyalty"
          size="xs"
          :color="props.state.loyalty.includes(loyalty) ? 'primary' : 'neutral'"
          :variant="props.state.loyalty.includes(loyalty) ? 'solid' : 'outline'"
          :aria-pressed="props.state.loyalty.includes(loyalty) ? 'true' : 'false'"
          :label="LOYALTY_LABELS[loyalty]"
          @click="toggle('loyalty', loyalty)"
        />
      </div>
    </fieldset>

    <UFormField
      label="Pack or cycle"
      hint="Any of"
      :ui="{ label: 'filter-label', container: 'mt-2' }"
    >
      <ReleasePicker
        :cycles="props.cycles"
        :selection="release"
        :format="format"
        @update="setRelease"
      />
    </UFormField>

    <UFormField
      v-if="loggedIn"
      label="My collection"
      :ui="{ label: 'filter-label', container: 'mt-2' }"
    >
      <USelect
        v-model="ownedModel"
        :items="ownedItems"
        value-key="value"
        class="w-full"
        data-testid="owned-filter"
      />
      <template #help>
        <NuxtLink to="/collection" class="text-xs text-muted hover:text-primary"
          >Choose the packs you own</NuxtLink
        >
      </template>
    </UFormField>

    <UFormField label="Traits" hint="Has all" :ui="{ label: 'filter-label', container: 'mt-2' }">
      <USelectMenu
        v-model="traitModel"
        :items="traitItems"
        value-key="value"
        multiple
        placeholder="Any trait"
        data-testid="trait-filter"
        :search-input="{ placeholder: 'Find a trait…' }"
        :loading="!props.facets"
        :virtualize="traitItems.length > 80"
        class="w-full"
      >
        <template #item-label="{ item }">
          <UTooltip
            :text="item.help ?? undefined"
            :disabled="!item.help"
            :content="{ side: 'right', sideOffset: 12 }"
            :ui="TOOLTIP_UI"
          >
            <span class="glossary-option" :data-help="item.help ?? undefined">{{
              item.label
            }}</span>
          </UTooltip>
          <span v-if="item.help" class="sr-only">. {{ item.help }}</span>
        </template>
        <template #item-trailing="{ item }">
          <span class="font-mono text-xs whitespace-nowrap text-dimmed">{{ item.count }}</span>
        </template>
      </USelectMenu>
    </UFormField>

    <UFormField label="Keywords" hint="Has all" :ui="{ label: 'filter-label', container: 'mt-2' }">
      <USelectMenu
        v-model="keywordModel"
        :items="keywordItems"
        value-key="value"
        multiple
        placeholder="Any keyword"
        data-testid="keyword-filter"
        :search-input="{ placeholder: 'Find a keyword…' }"
        :loading="!props.facets"
        class="w-full"
      >
        <template #item-label="{ item }">
          <UTooltip
            :text="item.help ?? undefined"
            :disabled="!item.help"
            :content="{ side: 'right', sideOffset: 12 }"
            :ui="TOOLTIP_UI"
          >
            <span class="glossary-option" :data-help="item.help ?? undefined">{{
              item.label
            }}</span>
          </UTooltip>
          <span v-if="item.help" class="sr-only">. {{ item.help }}</span>
        </template>
        <template #item-trailing="{ item }">
          <span class="font-mono text-xs whitespace-nowrap text-dimmed">{{ item.count }}</span>
        </template>
      </USelectMenu>
    </UFormField>

    <fieldset :aria-labelledby="ids.stats">
      <legend :id="ids.stats" class="filter-legend">Statistics</legend>
      <div class="grid grid-cols-[1fr_4.25rem_auto_4.25rem] items-center gap-x-1.5 gap-y-2">
        <template v-for="key in STAT_KEYS" :key="key">
          <span class="flex items-center gap-2 text-toned">
            <GameSymbol v-if="key === 'cost'" name="resource" class="size-3.5 text-gilt-400" />
            <UIcon v-else :name="STAT_META[key].icon!" class="size-3.5 text-gilt-400" />
            {{ STAT_META[key].label }}
          </span>
          <UInput
            type="number"
            inputmode="numeric"
            min="0"
            max="99"
            size="xs"
            placeholder="min"
            :model-value="props.state.ranges[key].min ?? undefined"
            :aria-label="`${STAT_META[key].label}: at least`"
            :data-testid="`range-${key}-min`"
            @change="setRange(key, 'min', $event)"
          />
          <span class="text-dimmed" aria-hidden="true">–</span>
          <UInput
            type="number"
            inputmode="numeric"
            min="0"
            max="99"
            size="xs"
            placeholder="max"
            :model-value="props.state.ranges[key].max ?? undefined"
            :aria-label="`${STAT_META[key].label}: at most`"
            :data-testid="`range-${key}-max`"
            @change="setRange(key, 'max', $event)"
          />
        </template>
      </div>
    </fieldset>

    <div class="space-y-3">
      <UTooltip
        :ui="TOOLTIP_UI"
        :text="availability.pledgeReason ?? ''"
        :disabled="!availability.pledgeReason"
      >
        <div>
          <USwitch
            v-model="pledgeOnly"
            label="Pledge cards only"
            :disabled="!availability.pledges"
            :description="availability.pledgeReason ?? undefined"
            data-testid="pledge-filter"
          />
        </div>
      </UTooltip>
      <USwitch v-model="uniqueOnly" label="Unique cards only" />
    </div>
  </div>
</template>

<style scoped>
.filter-legend {
  display: block;
  margin-bottom: 0.5rem;
}
.filter-legend,
:deep(.filter-label) {
  font-family: var(--font-display);
  font-size: 0.78rem;
  font-weight: 400;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ui-text-toned);
}
.faction-toggle {
  transition:
    opacity 0.15s,
    filter 0.15s,
    box-shadow 0.15s;
  opacity: 0.55;
  filter: saturate(0.5);
}
.faction-toggle:hover {
  opacity: 0.9;
  filter: none;
}
.faction-toggle[aria-pressed='true'] {
  opacity: 1;
  filter: none;
  box-shadow:
    0 0 0 2px var(--ui-bg),
    0 0 0 3px var(--color-gilt-300);
}
.faction-toggle:focus-visible {
  outline: 2px solid var(--color-plasma-300);
  outline-offset: 3px;
}
</style>
