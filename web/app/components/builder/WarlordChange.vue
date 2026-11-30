<script setup lang="ts">
import type { CardDetail, CardPage, CardSummary } from '#shared/api/cards'
import { FACTION_NAMES } from '#shared/domain'
import { builderCardFromDetail, type WarlordChange } from '~/composables/useDeckBuilder'

/**
 * "Change warlord" for a saved deck: pick another warlord, confirm what changes, and the deck
 * keeps its key (saving then updates it). The signature squad follows the new warlord.
 */
const emit = defineEmits<{ notice: [message: string] }>()
const builder = useDeckBuilder()
const open = ref(false)
const q = ref('')
const chosen = ref<CardSummary | null>(null)
const preview = ref<WarlordChange | null>(null)
const pending = ref(false)
const failure = ref<string | null>(null)

const { data, status, execute } = useLazyFetch<CardPage>('/api/v1/cards', {
  key: 'warlord-change-options',
  query: { type: 'warlord', pageSize: 100, sort: 'name' },
  immediate: false,
})
const warlords = computed(() => {
  const needle = q.value.trim().toLowerCase()
  return (data.value?.items ?? []).filter(
    (w) =>
      w.slug !== builder.draft.value?.warlord && (!needle || w.name.toLowerCase().includes(needle)),
  )
})

watch(open, (isOpen) => {
  if (isOpen) {
    chosen.value = null
    preview.value = null
    failure.value = null
    q.value = ''
    if (!data.value) void execute()
  }
})

let detail: CardDetail | null = null
async function choose(w: CardSummary) {
  chosen.value = w
  failure.value = null
  pending.value = true
  try {
    detail = await $fetch<CardDetail>(`/api/v1/cards/${encodeURIComponent(w.slug)}`)
    preview.value = builder.previewWarlordChange(builderCardFromDetail(detail).card)
  } catch {
    failure.value = 'That warlord could not be loaded. Please try again.'
    chosen.value = null
  } finally {
    pending.value = false
  }
}

function confirm() {
  if (!detail || !preview.value) return
  const { card, squad } = builderCardFromDetail(detail)
  builder.setWarlord(card, squad)
  emit('notice', `${card.name} now leads this deck. Save to keep the change.`)
  open.value = false
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Change warlord"
    description="The deck keeps its cards, link, likes and comments; nothing is saved until you save it."
    :ui="{ content: 'sm:max-w-xl' }"
  >
    <UButton
      size="xs"
      color="neutral"
      variant="ghost"
      icon="i-fas-arrows-to-circle"
      label="Change warlord"
      class="-ms-2"
      data-testid="change-warlord"
    />
    <template #body>
      <UAlert
        v-if="failure"
        class="mb-4"
        color="error"
        variant="subtle"
        icon="i-fas-circle-exclamation"
        :title="failure"
      />
      <div v-if="chosen && preview" class="space-y-3" data-testid="warlord-change-confirm">
        <p class="text-toned">
          Change the warlord from
          <strong class="text-highlighted">{{ preview.from ?? 'none' }}</strong> to
          <strong class="text-highlighted">{{ preview.to }}</strong>?
        </p>
        <ul class="list-disc space-y-1 ps-5 text-sm text-toned">
          <li>The signature squad is replaced by {{ preview.to }}’s own.</li>
          <li v-if="preview.dropsAlly">
            {{ FACTION_NAMES[preview.dropsAlly] }} is not an ally {{ preview.to }} may take, so it
            is removed.
          </li>
          <li v-if="preview.dropsSynapse">The synapse unit is removed.</li>
          <li v-if="preview.removesCards.length">
            Copies of {{ preview.removesCards.join(', ') }} leave the main deck: they now come with
            the squad.
          </li>
          <li v-if="preview.renames">The deck is renamed {{ preview.to }}.</li>
          <li>Cards the new warlord cannot use stay in the deck and are flagged for you.</li>
        </ul>
      </div>
      <div v-else class="space-y-3">
        <UInput
          v-model="q"
          type="search"
          icon="i-fas-magnifying-glass"
          placeholder="Find a warlord"
          aria-label="Find a warlord"
          class="w-full"
          autofocus
        />
        <div v-if="status === 'pending' && !data" class="grid place-items-center py-10">
          <ServoSkullLoader label="Mustering warlords…" />
        </div>
        <ul
          v-else
          class="max-h-80 divide-y divide-(--rule-soft) overflow-y-auto"
          data-testid="warlord-options"
        >
          <li v-for="w in warlords" :key="w.slug">
            <button
              type="button"
              class="flex w-full items-center gap-3 px-1 py-2 text-start hover:text-primary focus-visible:outline-2 focus-visible:outline-plasma-300 disabled:opacity-50"
              :disabled="pending"
              @click="choose(w)"
            >
              <FactionGlyph :faction="w.faction" class="size-5 shrink-0" />
              <span class="font-semibold">{{ w.name }}</span>
              <span class="ms-auto text-xs text-muted">{{ FACTION_NAMES[w.faction] }}</span>
            </button>
          </li>
          <li v-if="warlords.length === 0" class="py-6 text-center text-muted">
            No warlord matches.
          </li>
        </ul>
      </div>
    </template>
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <template v-if="chosen && preview">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-fas-arrow-left"
            label="Back"
            @click="chosen = null"
          />
          <UButton
            icon="i-fas-arrows-to-circle"
            :label="`Change to ${preview.to}`"
            data-testid="confirm-warlord-change"
            @click="confirm"
          />
        </template>
        <UButton v-else color="neutral" variant="outline" label="Cancel" @click="open = false" />
      </div>
    </template>
  </UModal>
</template>
