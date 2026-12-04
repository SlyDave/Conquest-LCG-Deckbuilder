<script setup lang="ts">
import type { CardPage, CardSummary } from '#shared/api/cards'

/** Type-ahead card picker over GET /api/v1/cards; emits the chosen card and clears itself. */
const props = withDefaults(defineProps<{ placeholder?: string; type?: string; label?: string }>(), {
  placeholder: 'Find a card…',
  type: undefined,
  label: 'Find a card',
})
const emit = defineEmits<{ select: [card: CardSummary] }>()

const searchTerm = ref('')
const results = ref<CardSummary[]>([])
const loading = ref(false)
interface Option {
  label: string
  value: string
  card: CardSummary
  suffix: string
}
const selected = ref<Option | undefined>(undefined)

let timer: ReturnType<typeof setTimeout> | undefined
let seq = 0
watch(searchTerm, (term) => {
  clearTimeout(timer)
  const q = term.trim()
  if (q.length < 2) {
    results.value = []
    return
  }
  timer = setTimeout(async () => {
    const mine = ++seq
    loading.value = true
    try {
      const page = await $fetch<CardPage>('/api/v1/cards', {
        query: { q, pageSize: 12, ...(props.type ? { type: props.type } : {}) },
      })
      if (mine === seq) results.value = page.items
    } catch {
      if (mine === seq) results.value = []
    } finally {
      if (mine === seq) loading.value = false
    }
  }, 200)
})
onBeforeUnmount(() => clearTimeout(timer))

const items = computed<Option[]>(() =>
  results.value.map((card) => ({
    label: card.name,
    value: card.slug,
    card,
    suffix: card.pack.name,
  })),
)

function onSelect(item: Option | undefined) {
  if (item) emit('select', item.card)
  nextTick(() => {
    selected.value = undefined
    searchTerm.value = ''
  })
}
</script>

<template>
  <UInputMenu
    v-model="selected"
    v-model:search-term="searchTerm"
    :items="items"
    :loading="loading"
    ignore-filter
    :placeholder="props.placeholder"
    :aria-label="props.label"
    icon="i-fas-magnifying-glass"
    class="w-full"
    :content="{ hideWhenEmpty: true }"
    @update:model-value="onSelect"
  >
    <template #item-label="{ item }">
      <span class="flex items-center gap-2">
        <FactionGlyph
          :faction="item.card.faction"
          decorative
          class="size-3.5 shrink-0"
          :style="{ color: `var(--color-faction-${item.card.faction})` }"
        />
        <span>{{ item.label }}</span>
        <span class="text-xs text-dimmed">{{ item.suffix }}</span>
      </span>
    </template>
  </UInputMenu>
</template>
