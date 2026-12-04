<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { FACTIONS, FACTION_SLUGS } from '~/utils/factions'
import type { CardImageVariant } from '~/utils/card-images'
import type { GameSymbolName } from '~/utils/glyphs'
import { THEME_GROUPS } from '~/utils/themes'

useSeoMeta({ title: 'Style guide · Conquest Deckbuilder', robots: 'noindex' })

const colorMode = useColorMode()
const isDark = computed({
  get: () => colorMode.value === 'dark',
  set: (dark: boolean) => {
    colorMode.preference = dark ? 'dark' : 'light'
  },
})

const { theme, themes } = useTheme()
const THEMED_SCALES = ['ultramarine', 'gilt', 'plasma'] as const
const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '')

const SCALES = [
  'gunmetal',
  'ultramarine',
  'gilt',
  'bone',
  'crimson',
  'plasma',
  'cogitator',
] as const
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
const SEMANTIC = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const
const SURFACES = [
  { name: 'bg', cls: 'bg-default' },
  { name: 'bg-muted', cls: 'bg-muted' },
  { name: 'bg-elevated', cls: 'bg-elevated' },
  { name: 'bg-accented', cls: 'bg-accented' },
  { name: 'bg-inverted', cls: 'bg-inverted' },
]
const TEXTS = [
  { name: 'text-highlighted', cls: 'text-highlighted' },
  { name: 'text (default)', cls: 'text-default' },
  { name: 'text-toned', cls: 'text-toned' },
  { name: 'text-muted', cls: 'text-muted' },
  { name: 'text-dimmed', cls: 'text-dimmed' },
]
const BUTTON_VARIANTS = ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'] as const

const variant = ref<CardImageVariant>('front')
const variantItems = [
  { label: 'Front', value: 'front' },
  { label: 'Bloodied', value: 'bloodied' },
  { label: 'Apoka errata', value: 'errata-apoka' },
]
const SYMBOLS: GameSymbolName[] = ['resource', 'faith', 'material', 'strongpoint', 'technology']

const modalOpen = ref(false)
const switchOn = ref(true)
const checked = ref(true)
const text = ref('')
const selectValue = ref('standard')

interface Row {
  warlord: string
  faction: string
  cards: number
  status: string
}
const rows: Row[] = [
  { warlord: 'Commander Shadowsun', faction: 'Tau', cards: 50, status: 'Valid' },
  { warlord: 'Captain Cato Sicarius', faction: 'Space Marines', cards: 50, status: 'Valid' },
  { warlord: 'Baharroth', faction: 'Eldar', cards: 47, status: 'Too few cards' },
]
const columns: TableColumn<Row>[] = [
  { accessorKey: 'warlord', header: 'Warlord' },
  { accessorKey: 'faction', header: 'Faction' },
  { accessorKey: 'cards', header: 'Cards' },
  { accessorKey: 'status', header: 'Status' },
]
const tabs = [
  { label: 'Army', slot: 'army' as const },
  { label: 'Support', slot: 'support' as const },
  { label: 'Event', slot: 'event' as const },
]
</script>

<template>
  <UContainer class="space-y-14 py-10">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Design system</p>
        <h1 class="stencil text-4xl">Style guide</h1>
        <p class="mt-2 max-w-2xl text-toned">
          Every token and component used on the site. Switch the colour mode to check both the
          gunmetal (dark) and parchment (light) versions of each colour theme.
        </p>
      </div>
      <div class="flex items-center gap-4">
        <ThemePicker block />
        <ClientOnly>
          <USwitch
            v-model="isDark"
            label="Dark mode"
            checked-icon="i-fas-moon"
            unchecked-icon="i-fas-sun"
          />
        </ClientOnly>
      </div>
    </header>

    <!-- Colour themes -->
    <section class="space-y-6" aria-labelledby="sg-themes">
      <GiltDivider label="Colour themes" glyph="cog" />
      <h2 id="sg-themes" class="sr-only">Colour themes</h2>
      <p class="max-w-3xl text-toned">
        Each theme swaps the accent (<code class="font-mono text-sm">ultramarine</code>), trim
        (<code class="font-mono text-sm">gilt</code>) and glow (<code class="font-mono text-sm"
          >plasma</code
        >) scales and tints the plates, in both colour modes. Palettes are generated from
        <code class="font-mono text-sm">app/utils/themes.ts</code>
        and every text, link and button pairing is checked for WCAG AA contrast.
      </p>
      <div v-for="group in THEME_GROUPS" :key="group.id" class="space-y-3">
        <h3 class="eyebrow">{{ group.label }}</h3>
        <ul class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <li
            v-for="t in themes.filter((x) => x.group === group.id)"
            :key="t.id"
            :data-theme="t.id"
            class="plate rivets page-texture space-y-3 p-4 text-default"
            :data-testid="`theme-preview-${t.id}`"
          >
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="eyebrow">{{ group.label }}</p>
                <p class="stencil text-lg">{{ t.label }}</p>
              </div>
              <UBadge
                v-if="theme === t.id"
                label="Active"
                color="primary"
                icon="i-fas-check"
                size="sm"
              />
            </div>
            <p class="text-sm text-toned">{{ t.scheme }}</p>
            <div class="space-y-1">
              <div
                v-for="scale in THEMED_SCALES"
                :key="scale"
                class="grid grid-cols-11 overflow-hidden rounded-(--ui-radius) ring ring-(--plate-edge)"
                :title="scale"
              >
                <div
                  v-for="shade in SHADES"
                  :key="shade"
                  class="h-4"
                  :style="{ background: `var(--color-${scale}-${shade})` }"
                />
              </div>
            </div>
            <div
              class="metal-texture bevel flex flex-wrap items-center gap-2 rounded-(--ui-radius) p-2"
            >
              <UButton
                size="sm"
                :label="theme === t.id ? 'Applied' : 'Apply'"
                :disabled="theme === t.id"
                @click="theme = t.id"
              />
              <UButton size="sm" color="secondary" label="Trim" />
              <UButton size="sm" color="neutral" variant="outline" label="Plate" />
              <ULink to="#sg-themes" class="text-sm text-primary underline">Link</ULink>
              <UIcon name="i-fas-shield" class="size-4 text-plasma-300" />
              <GameSymbol name="resource" class="size-4 text-gilt-400" />
            </div>
            <p class="text-xs text-muted">
              Sources:
              <template v-for="(src, i) in t.sources" :key="src">
                <a
                  :href="src"
                  target="_blank"
                  rel="noopener"
                  class="underline hover:text-primary"
                  >{{ hostOf(src) }}</a><span v-if="i < t.sources.length - 1">, </span>
              </template>
              <span v-if="!t.sources.length">the game's box art</span>
            </p>
          </li>
        </ul>
      </div>
    </section>

    <!-- Colour -->
    <section class="space-y-6" aria-labelledby="sg-colour">
      <GiltDivider label="Colour" glyph="cog" />
      <h2 id="sg-colour" class="sr-only">Colour</h2>
      <div class="space-y-3">
        <div
          v-for="scale in SCALES"
          :key="scale"
          class="grid grid-cols-[6.5rem_1fr] items-center gap-3"
        >
          <span class="font-mono text-xs text-muted">{{ scale }}</span>
          <div
            class="grid grid-cols-11 overflow-hidden rounded-(--ui-radius) ring ring-(--plate-edge)"
          >
            <div
              v-for="shade in SHADES"
              :key="shade"
              class="h-10 sm:h-12"
              :style="{ background: `var(--color-${scale}-${shade})` }"
              :title="`${scale}-${shade}`"
            >
              <span
                class="hidden p-1 font-mono text-[0.6rem] sm:block"
                :class="shade <= 400 ? 'text-gunmetal-950' : 'text-gunmetal-50'"
                >{{ shade }}</span
              >
            </div>
          </div>
        </div>
      </div>
      <div class="grid gap-4 lg:grid-cols-3">
        <PlatePanel title="Semantic" eyebrow="ui.colors">
          <ul class="grid grid-cols-2 gap-2">
            <li v-for="c in SEMANTIC" :key="c" class="flex items-center gap-2">
              <span
                class="size-6 rounded-(--ui-radius) ring ring-black/40"
                :style="{ background: `var(--ui-${c === 'neutral' ? 'text-muted' : c})` }"
              />
              <span class="font-mono text-xs">{{ c }}</span>
            </li>
          </ul>
        </PlatePanel>
        <PlatePanel title="Surfaces &amp; text" eyebrow="CSS variables">
          <div class="flex gap-1.5">
            <div v-for="s in SURFACES" :key="s.name" class="flex-1">
              <div class="h-10 rounded-(--ui-radius) ring ring-(--plate-edge)" :class="s.cls" />
              <p class="mt-1 truncate font-mono text-[0.6rem] text-muted">{{ s.name }}</p>
            </div>
          </div>
          <ul class="mt-3 space-y-0.5 text-sm">
            <li v-for="t in TEXTS" :key="t.name" :class="t.cls">
              {{ t.name }}: the Emperor protects
            </li>
          </ul>
        </PlatePanel>
        <PlatePanel title="Factions" eyebrow="Faction colours">
          <div class="flex flex-wrap gap-2">
            <FactionChip v-for="slug in FACTION_SLUGS" :key="slug" :faction="slug" size="sm" />
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <FactionChip v-for="slug in FACTION_SLUGS" :key="slug" :faction="slug" icon-only />
          </div>
        </PlatePanel>
      </div>
    </section>

    <!-- Typography -->
    <section class="space-y-6" aria-labelledby="sg-type">
      <GiltDivider label="Typography" glyph="cog" />
      <h2 id="sg-type" class="sr-only">Typography</h2>
      <div class="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div class="space-y-3">
          <AppWordmark size="lg" />
          <p class="stencil text-4xl">Heading one · Black Ops One</p>
          <p class="stencil text-2xl">Heading two · Planetary conquest</p>
          <p class="stencil text-lg">Heading three · Command struggle</p>
          <p class="eyebrow">Eyebrow · widely spaced caps</p>
          <p class="max-w-prose">
            Body text is set in Saira. In the grim darkness of the far future there is only war, and
            a great deal of card text to read, so body copy stays bone-coloured and comfortably
            sized.
          </p>
          <p class="font-mono">Share Tech Mono · 0123456789 · COST 3 · HP 12</p>
        </div>
        <PlatePanel title="Game symbols" eyebrow="Drawn for this site">
          <ul class="flex flex-wrap gap-5">
            <li v-for="s in SYMBOLS" :key="s" class="flex flex-col items-center gap-1">
              <GameSymbol :name="s" class="size-8 text-gilt-400" />
              <span class="font-mono text-xs text-muted">{{ s }}</span>
            </li>
          </ul>
          <USeparator class="my-4" />
          <p class="mb-2 text-sm text-muted">Font Awesome Pro (local collection)</p>
          <div class="flex flex-wrap gap-3 text-xl text-toned">
            <UIcon name="i-fas-magnifying-glass" />
            <UIcon name="i-far-star" />
            <UIcon name="i-fal-magnifying-glass" />
            <UIcon name="i-fad-skull" />
            <UIcon name="i-fad-book-skull" />
            <UIcon name="i-fad-gear" />
            <UIcon name="i-fas-swords" />
            <UIcon name="i-fas-crosshairs" />
          </div>
        </PlatePanel>
      </div>
    </section>

    <!-- Nuxt UI controls -->
    <section class="space-y-6" aria-labelledby="sg-controls">
      <GiltDivider label="Controls" glyph="cog" />
      <h2 id="sg-controls" class="sr-only">Controls</h2>
      <div class="overflow-x-auto">
        <table class="text-sm">
          <tbody>
            <tr v-for="c in SEMANTIC" :key="c">
              <th class="pe-4 text-start font-mono text-xs font-normal text-muted">{{ c }}</th>
              <td v-for="v in BUTTON_VARIANTS" :key="v" class="p-1.5">
                <UButton :color="c" :variant="v" :label="v" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <UButton size="xs" label="Extra small" />
        <UButton size="sm" label="Small" />
        <UButton size="md" label="Medium" icon="i-fas-plus" />
        <UButton size="lg" label="Large" trailing-icon="i-fas-arrow-right" />
        <UButton size="xl" label="Loading" loading />
        <UButton label="Disabled" disabled />
      </div>

      <div class="grid gap-6 lg:grid-cols-2">
        <PlatePanel title="Form controls">
          <div class="space-y-4">
            <UFormField label="Deck name" help="Shown on your published deck.">
              <UInput v-model="text" placeholder="The Long Night of Tarsis" class="w-full" />
            </UFormField>
            <UFormField label="Search" error="No cards match that search.">
              <UInput icon="i-fas-magnifying-glass" placeholder="Search cards…" class="w-full" />
            </UFormField>
            <UFormField label="Format">
              <USelect
                v-model="selectValue"
                :items="[
                  { label: 'Standard', value: 'standard' },
                  { label: 'Apoka', value: 'apoka' },
                ]"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Notes">
              <UTextarea placeholder="Mulligan advice, key combos…" class="w-full" />
            </UFormField>
            <div class="flex flex-wrap gap-6">
              <UCheckbox v-model="checked" label="Include pledges" />
              <USwitch v-model="switchOn" label="Public deck" />
            </div>
          </div>
        </PlatePanel>
        <div class="space-y-4">
          <div class="flex flex-wrap gap-2">
            <UBadge v-for="c in SEMANTIC" :key="c" :color="c" :label="c" />
          </div>
          <div class="flex flex-wrap gap-2">
            <UBadge v-for="c in SEMANTIC" :key="c" :color="c" variant="outline" :label="c" />
          </div>
          <UAlert
            color="info"
            variant="subtle"
            icon="i-fas-circle-info"
            title="Errata applied"
            description="This card has an Apoka errata. The updated text is shown."
          />
          <UAlert
            color="error"
            variant="subtle"
            icon="i-fas-triangle-exclamation"
            title="Deck invalid"
            description="A deck must contain at least 50 cards."
          />
          <UCard>
            <template #header><h3 class="stencil text-lg">Card component</h3></template>
            <p class="text-sm text-toned">UCard is restyled as a riveted plate with a gilt edge.</p>
            <template #footer>
              <UButton
                label="Open modal"
                icon="i-fas-arrow-up-right-from-square"
                @click="modalOpen = true"
              />
            </template>
          </UCard>
          <UTabs :items="tabs" class="w-full">
            <template #army
              ><p class="p-2 text-sm text-toned">Army units fight at planets.</p></template
            >
            <template #support
              ><p class="p-2 text-sm text-toned">Supports stay at your headquarters.</p></template
            >
            <template #event
              ><p class="p-2 text-sm text-toned">Events are played and discarded.</p></template
            >
          </UTabs>
        </div>
      </div>
      <UTable :data="rows" :columns="columns" />
      <UModal
        v-model:open="modalOpen"
        title="Confirm deletion"
        description="This deck will be deleted permanently."
      >
        <template #body>
          <p class="text-sm text-toned">Are you sure? This cannot be undone.</p>
        </template>
        <template #footer>
          <div class="flex w-full justify-end gap-2">
            <UButton color="neutral" variant="outline" label="Cancel" @click="modalOpen = false" />
            <UButton
              color="error"
              label="Delete deck"
              icon="i-fas-trash"
              @click="modalOpen = false"
            />
          </div>
        </template>
      </UModal>
    </section>

    <!-- Site components -->
    <section class="space-y-6" aria-labelledby="sg-components">
      <GiltDivider label="Components" glyph="cog" />
      <h2 id="sg-components" class="sr-only">Components</h2>
      <div class="grid gap-6 lg:grid-cols-3">
        <PlatePanel title="Purity seals" eyebrow="PuritySeal">
          <div class="flex flex-wrap gap-3">
            <PuritySeal label="Loyal" />
            <PuritySeal label="Signature" glyph="cog" />
            <PuritySeal label="Valid deck" />
            <PuritySeal label="Small" size="sm" />
          </div>
        </PlatePanel>
        <PlatePanel title="Stat pips" eyebrow="StatPip">
          <div class="flex flex-wrap items-center gap-2">
            <StatPip stat="cost" :value="3" />
            <StatPip stat="command" :value="2" />
            <StatPip stat="attack" :value="4" />
            <StatPip stat="health" :value="5" />
            <StatPip stat="shield" :value="1" />
            <StatPip stat="cost" :value="null" size="sm" />
          </div>
        </PlatePanel>
        <PlatePanel title="Loader" eyebrow="ServoSkullLoader">
          <div class="flex items-end justify-around">
            <ServoSkullLoader size="sm" label="Seeking" />
            <ServoSkullLoader />
          </div>
        </PlatePanel>
        <CogitatorPanel
          title="Deck statistics"
          :rows="[
            { label: 'Army units', value: 22 },
            { label: 'Average cost', value: '1.86' },
            { label: 'Signature squad', value: '8/8' },
          ]"
        />
        <CogitatorPanel tone="cyan" title="Planet sequence" :flicker="false">
          <p>Osus IV → Barlus → Y’varn → Plannum → Elouith</p>
        </CogitatorPanel>
        <PlatePanel title="Dividers" eyebrow="GiltDivider">
          <div class="space-y-4">
            <GiltDivider />
            <GiltDivider glyph="cog" />
            <GiltDivider glyph="none" />
          </div>
        </PlatePanel>
      </div>

      <PlatePanel title="Card images" eyebrow="CardImage">
        <template #actions>
          <URadioGroup
            v-model="variant"
            :items="variantItems"
            orientation="horizontal"
            aria-label="Image variant"
          />
        </template>
        <div class="flex flex-wrap items-end gap-5">
          <figure class="w-40 space-y-1.5">
            <CardImage slug="aunlen" name="Aunlen" :variant="variant" />
            <figcaption class="font-mono text-xs text-muted">aunlen (warlord)</figcaption>
          </figure>
          <figure class="w-40 space-y-1.5">
            <CardImage slug="ardent-auxiliaries" name="Ardent Auxiliaries" :variant="variant" />
            <figcaption class="font-mono text-xs text-muted">ardent-auxiliaries</figcaption>
          </figure>
          <figure class="w-40 space-y-1.5">
            <CardImage slug="no-such-card" name="Missing card" />
            <figcaption class="font-mono text-xs text-muted">missing image</figcaption>
          </figure>
          <figure class="w-40 space-y-1.5">
            <CardImage slug="anshan" kind="planets" name="Anshan" />
            <figcaption class="font-mono text-xs text-muted">planet</figcaption>
          </figure>
        </div>
      </PlatePanel>

      <div class="flex flex-wrap items-center gap-10">
        <AppWordmark size="sm" />
        <AppWordmark size="md" />
        <div class="flex gap-4">
          <span
            v-for="slug in FACTION_SLUGS"
            :key="slug"
            class="size-8"
            :style="{ color: FACTIONS[slug].color }"
          >
            <FactionGlyph :faction="slug" class="size-full" />
          </span>
        </div>
      </div>
    </section>
  </UContainer>
</template>
