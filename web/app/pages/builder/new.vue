<script setup lang="ts">
import type { CardDetail } from '#shared/api/cards'
import { isFormatSlug } from '#shared/rules'
import { builderCardFromDetail } from '~/composables/useDeckBuilder'

useSeoMeta({
  title: 'New deck · Deck builder · Conquest Deckbuilder',
  description: 'Build a Warhammer 40,000: Conquest deck with live rules checking.',
  robots: 'noindex',
})

const route = useRoute()
const builder = useDeckBuilder()
const ready = ref(false)
const failure = ref<string | null>(null)

onMounted(async () => {
  builder.hydrate()
  const slug = typeof route.query.warlord === 'string' ? route.query.warlord : ''
  const format =
    typeof route.query.format === 'string' && isFormatSlug(route.query.format)
      ? route.query.format
      : undefined
  const current = builder.draft.value
  if (slug && !(current && !current.key && current.warlord === slug && current.dirty)) {
    try {
      const detail = await $fetch<CardDetail>(`/api/v1/cards/${encodeURIComponent(slug)}`)
      if (detail.type !== 'warlord') {
        failure.value = `${detail.name} is not a warlord.`
        return
      }
      const { card, squad } = builderCardFromDetail(detail)
      builder.start(card, squad, format)
    } catch {
      failure.value = 'That warlord could not be found.'
      return
    }
  }
  if (!builder.draft.value || builder.draft.value.key) {
    await navigateTo('/builder', { replace: true })
    return
  }
  // Drop the query so a refresh resumes the draft rather than starting again.
  if (slug) await navigateTo({ path: '/builder/new' }, { replace: true })
  const draft = builder.draft.value
  await builder.ensureCards([
    draft.warlord,
    ...draft.cards.map((c) => c.slug),
    ...(draft.pledge ? [draft.pledge] : []),
    ...(draft.synapse ? [draft.synapse] : []),
  ])
  ready.value = true
})
</script>

<template>
  <div>
    <BuilderDeckBuilder v-if="ready && builder.draft.value" />
    <div v-else-if="failure" class="mx-auto max-w-xl px-4 py-20 text-center">
      <p class="stencil text-2xl">{{ failure }}</p>
      <UButton to="/builder" class="mt-6" icon="i-fas-arrow-left" label="Choose a warlord" />
    </div>
    <div v-else class="grid place-items-center py-32">
      <ServoSkullLoader label="Preparing the muster…" />
    </div>
  </div>
</template>
