<script setup lang="ts">
import type { PlanetDetail } from '#shared/api/planets'
import { cardImageUrl } from '~/utils/card-images'
import { rulesTextToPlain } from '~/utils/rules-text'
import { unofficialTag } from '~/utils/card-filters'
import { STAT_HELP } from '~/utils/stat-help'

const route = useRoute()
const param = computed(() => String(route.params.slug ?? ''))
const { data: planet, error } = await useFetch<PlanetDetail>(
  () => `/api/v1/planets/${encodeURIComponent(param.value)}`,
  { key: `planet-${param.value}` },
)
if (error.value || !planet.value) {
  const status = error.value?.statusCode ?? 404
  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? 'Planet not found' : 'The planet survey could not be reached',
    fatal: true,
  })
}
if (planet.value.slug !== param.value) {
  await navigateTo(`/planets/${planet.value.slug}`, { redirectCode: 301, replace: true })
}
const p = computed(() => planet.value!)

const icons = computed(() =>
  (['material', 'technology', 'strongpoint'] as const).filter((k) => p.value.icons[k]),
)
const ICON_LABELS = { material: 'Material', technology: 'Technology', strongpoint: 'Strongpoint' }

const requestUrl = useRequestURL()
useSeoMeta({
  title: () => `${p.value.name} · Planets · Conquest Deckbuilder`,
  description: () =>
    `${p.value.name}, a planet from ${p.value.cycle.name}. ${rulesTextToPlain(p.value.text)}`.trim(),
  ogImage: () => {
    const path = cardImageUrl(p.value.slug, { size: 'full', kind: 'planets' })
    return path ? new URL(path, requestUrl.origin).href : undefined
  },
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-6 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-5 text-sm">
      <ol class="flex flex-wrap items-center gap-1.5 text-muted">
        <li><NuxtLink to="/planets" class="hover:text-highlighted">Planets</NuxtLink></li>
        <li aria-hidden="true"><UIcon name="i-fas-chevron-right" class="size-2.5" /></li>
        <li aria-current="page" class="text-toned">{{ p.name }}</li>
      </ol>
    </nav>
    <div class="grid gap-8 lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)] lg:gap-12">
      <PlanetImage
        :slug="p.slug"
        :name="p.name"
        size="full"
        eager
        sizes="(min-width: 1024px) 576px, 95vw"
      />
      <div class="min-w-0 space-y-6">
        <header>
          <p class="eyebrow">
            {{ p.cycle.name
            }}<template v-if="!p.cycle.official"> {{ unofficialTag(p.cycle) }}</template
            ><template v-if="p.sector"> · {{ p.sector }} sector</template>
          </p>
          <h1 class="stencil mt-1 text-3xl sm:text-4xl">{{ p.name }}</h1>
          <div class="mt-3">
            <ReleaseBadge :cycle="p.cycle" data-testid="release-badge" />
          </div>
        </header>
        <div class="flex flex-wrap gap-2" data-testid="planet-stats">
          <HelpTip :text="STAT_HELP.planetResources">
            <span
              class="bevel inline-flex h-8 items-center gap-1.5 rounded-(--ui-radius) border border-black/50 bg-gunmetal-800 px-2.5 font-mono text-gunmetal-50"
            >
              <GameSymbol name="resource" class="size-4 text-gilt-300" /> {{ p.resources }}
              <span class="sr-only">resources</span>
            </span>
          </HelpTip>
          <HelpTip :text="STAT_HELP.planetCards">
            <span
              class="bevel inline-flex h-8 items-center gap-1.5 rounded-(--ui-radius) border border-black/50 bg-gunmetal-800 px-2.5 font-mono text-gunmetal-50"
            >
              <UIcon name="i-fad-cards-blank" class="size-4 text-plasma-300" /> {{ p.cards }}
              <span class="sr-only">cards</span>
            </span>
          </HelpTip>
          <HelpTip v-for="icon in icons" :key="icon" :text="STAT_HELP[icon]">
            <span
              class="bevel inline-flex h-8 items-center gap-1.5 rounded-(--ui-radius) border border-black/50 bg-gunmetal-800 px-2.5 text-sm font-semibold tracking-wider text-gunmetal-50 uppercase"
            >
              <GameSymbol :name="icon" class="size-4 text-gilt-300" /> {{ ICON_LABELS[icon] }}
            </span>
          </HelpTip>
        </div>
        <PlatePanel v-if="p.text || p.commitText" title="Planet text" :rivets="false">
          <RulesText :text="p.text" />
          <RulesText v-if="p.commitText" :text="p.commitText" class="mt-2" />
        </PlatePanel>
        <PlatePanel
          v-if="p.faqs.length || p.clarifications.length"
          id="rulings"
          title="Rulings"
          eyebrow="FAQ & clarifications"
          :rivets="false"
          class="scroll-mt-24"
        >
          <div class="space-y-6">
            <FaqEntry v-for="f in p.faqs" :key="f.position" :faq="f" :current-slug="p.slug" />
            <MarkdownLite
              v-for="cl in p.clarifications"
              :key="`cl-${cl.position}`"
              :text="cl.text"
              class="text-toned"
            />
          </div>
        </PlatePanel>
        <p v-if="p.pack" class="text-sm text-muted">From {{ p.pack.name }}.</p>
      </div>
    </div>
  </div>
</template>
