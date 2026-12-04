<script setup lang="ts">
import type { InputMenuItem } from '@nuxt/ui'
import type { CardPage, CardSummary } from '#shared/api/cards'
import { FACTION_NAMES } from '#shared/domain'
import { CARD_TYPE_LABELS } from '~/utils/card-meta'

/**
 * Header card search: type to see the top six matches (arrow keys and Enter to open one);
 * Enter with nothing highlighted, or the last item, opens the full search on /cards.
 */
const props = withDefaults(defineProps<{ size?: 'sm' | 'md' | 'lg' }>(), { size: 'sm' })

const term = ref('')
const results = ref<CardSummary[]>([])
const loading = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
let sequence = 0
let selecting = false

watch(term, (value) => {
  clearTimeout(timer)
  const q = value.trim()
  if (q.length < 2) {
    results.value = []
    loading.value = false
    return
  }
  timer = setTimeout(async () => {
    const id = ++sequence
    loading.value = true
    try {
      const page = await $fetch<CardPage>('/api/v1/cards', { query: { q, pageSize: 6 } })
      if (id === sequence) results.value = page.items
    } catch {
      if (id === sequence) results.value = []
    } finally {
      if (id === sequence) loading.value = false
    }
  }, 180)
})
onBeforeUnmount(() => clearTimeout(timer))

async function go(to: Parameters<typeof navigateTo>[0]) {
  selecting = true
  clearTimeout(timer)
  sequence++
  await navigateTo(to)
  term.value = ''
  results.value = []
  selecting = false
}

const items = computed<InputMenuItem[]>(() => {
  const q = term.value.trim()
  if (!q) return []
  return [
    ...results.value.map((card) => ({
      label: card.name,
      description: `${FACTION_NAMES[card.faction]} · ${CARD_TYPE_LABELS[card.type]}`,
      card,
      onSelect: (): void => void go(`/cards/${card.slug}`),
    })),
    {
      label: `Search all cards for “${q}”`,
      icon: 'i-fas-magnifying-glass',
      onSelect: (): void => void go({ path: '/cards', query: { q } }),
    },
  ]
})

function cardOf(item: unknown): CardSummary | undefined {
  return typeof item === 'object' && item !== null && 'card' in item
    ? (item as { card?: CardSummary }).card
    : undefined
}

function submit() {
  if (selecting) return
  const q = term.value.trim()
  void go({ path: '/cards', query: q ? { q } : {} })
}
</script>

<template>
  <form role="search" @submit.prevent="submit">
    <UInputMenu
      v-model="term"
      mode="autocomplete"
      :items="items"
      ignore-filter
      :loading="loading"
      icon="i-fas-magnifying-glass"
      placeholder="Search cards…"
      aria-label="Search cards"
      :size="props.size"
      class="w-full"
      :content="{ align: 'end' }"
      :ui="{ content: 'min-w-80', trailing: 'hidden' }"
      data-testid="header-search"
    >
      <template #item-leading="{ item }">
        <FactionGlyph
          v-if="cardOf(item)"
          :faction="cardOf(item)!.faction"
          decorative
          class="size-4 shrink-0"
          :style="{ color: `var(--color-faction-${cardOf(item)!.faction})` }"
        />
        <UIcon v-else name="i-fas-magnifying-glass" class="size-4 shrink-0 text-muted" />
      </template>
    </UInputMenu>
  </form>
</template>
