<script setup lang="ts">
import type { Deck } from '#shared/api/decks'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const key = computed(() => String(route.params.key ?? ''))

const { data, error } = await useFetch<{ deck: Deck }>(
  () => `/api/v1/decks/${encodeURIComponent(key.value)}`,
  { key: `builder-deck-${key.value}` },
)
if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'Deck not found',
    fatal: true,
  })
}
if (!data.value.deck.isOwner) {
  throw createError({
    statusCode: 403,
    statusMessage: 'Only the deck’s owner can edit it. Make a copy from the deck page instead.',
    fatal: true,
  })
}

useSeoMeta({
  title: () => `Editing ${data.value?.deck.name ?? 'deck'} · Conquest Deckbuilder`,
  robots: 'noindex',
})

const builder = useDeckBuilder()
const ready = ref(false)
const restored = ref(false)

function load() {
  builder.loadDeck(data.value!.deck)
  restored.value = false
}

onMounted(async () => {
  builder.hydrate()
  const local = builder.draft.value
  if (local && local.key === key.value && local.dirty) {
    restored.value = true
    const d = local
    await builder.ensureCards([
      d.warlord,
      ...d.cards.map((c) => c.slug),
      ...(d.pledge ? [d.pledge] : []),
      ...(d.synapse ? [d.synapse] : []),
    ])
  } else load()
  ready.value = true
})
</script>

<template>
  <div>
    <div v-if="restored" class="mx-auto max-w-(--ui-container) px-4 pt-4 sm:px-6 lg:px-8">
      <UAlert
        color="info"
        variant="subtle"
        icon="i-fas-rotate-left"
        title="Unsaved changes restored"
        description="This browser had changes to this deck that were not saved yet."
        :actions="[
          {
            label: 'Discard changes',
            color: 'neutral',
            variant: 'outline',
            onClick: load,
          },
        ]"
        data-testid="restored-alert"
      />
    </div>
    <BuilderDeckBuilder v-if="ready && builder.draft.value" />
    <div v-else class="grid place-items-center py-32">
      <ServoSkullLoader label="Retrieving deck…" />
    </div>
  </div>
</template>
