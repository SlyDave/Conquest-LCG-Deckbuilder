<script setup lang="ts">
import type { ImportedDeck } from '#shared/api/decks'
import { FORMAT_SLUGS, type FormatSlug } from '#shared/rules'
import { FORMAT_LABELS, issueTitle } from '~/utils/deck-rules'

/**
 * Pastes or uploads a deck list, sends it to POST /api/v1/decks/import, shows what could not
 * be matched, then opens the result in the builder.
 */
const emit = defineEmits<{ opened: [] }>()

const SOURCES = [
  {
    value: 'conquestdb',
    label: 'ConquestDB text',
    hint: 'The old site’s plain-text export.',
  },
  { value: 'cardgamedb', label: 'CardgameDB', hint: 'A list copied from CardgameDB.' },
  { value: 'octgn', label: 'OCTGN', hint: 'An OCTGN deck file (.o8d) or list.' },
  {
    value: 'tts',
    label: 'Tabletop Simulator',
    hint: 'A saved object (.json) from Tabletop Simulator.',
  },
] as const
type Source = (typeof SOURCES)[number]['value']

const source = ref<Source>('conquestdb')
const deckFormat = ref<FormatSlug>('apoka')
const text = ref('')
const fileName = ref<string | null>(null)
const busy = ref(false)
const opening = ref(false)
const error = ref<string | null>(null)
const result = ref<ImportedDeck | null>(null)

const sourceItems = SOURCES.map((s) => ({ label: s.label, value: s.value }))
const formatItems = FORMAT_SLUGS.map((slug) => ({ label: FORMAT_LABELS[slug], value: slug }))
const hint = computed(() => SOURCES.find((s) => s.value === source.value)?.hint)

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (file.size > 500_000) {
    error.value = 'That file is too large to be a deck list (500 KB at most).'
    return
  }
  fileName.value = file.name
  text.value = await file.text()
  if (/\.json$/i.test(file.name)) source.value = 'tts'
  else if (/\.o8d$/i.test(file.name)) source.value = 'octgn'
}

async function submit() {
  error.value = null
  result.value = null
  if (!text.value.trim()) {
    error.value = 'Paste a deck list or choose a file first.'
    return
  }
  busy.value = true
  try {
    result.value = await $fetch<ImportedDeck>('/api/v1/decks/import', {
      method: 'POST',
      body: { format: source.value, text: text.value, deckFormat: deckFormat.value },
    })
  } catch (e) {
    error.value = problemMessage(toProblem(e))
  } finally {
    busy.value = false
  }
}

const builder = useDeckBuilder()
async function open() {
  if (!result.value) return
  opening.value = true
  try {
    const deck = result.value.deck
    const missing = await builder.ensureCards([
      deck.warlord,
      ...deck.cards.map((c) => c.slug),
      ...(deck.pledge ? [deck.pledge] : []),
      ...(deck.synapse ? [deck.synapse] : []),
    ])
    if (deck.warlord && missing.includes(deck.warlord)) {
      error.value = 'The deck’s warlord could not be loaded. Please try again.'
      return
    }
    if (!deck.warlord) {
      error.value = 'No warlord was found in that list, so it cannot be opened in the builder.'
      return
    }
    builder.loadImported(deck)
    emit('opened')
    await navigateTo('/builder/new')
  } finally {
    opening.value = false
  }
}

const cardCount = computed(
  () => result.value?.deck.cards.reduce((sum, c) => sum + c.quantity, 0) ?? 0,
)
</script>

<template>
  <div class="space-y-4" data-testid="import-form">
    <form v-if="!result" class="space-y-4" @submit.prevent="submit">
      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField label="Import from" :help="hint">
          <USelect
            v-model="source"
            :items="sourceItems"
            class="w-full"
            data-testid="import-source"
          />
        </UFormField>
        <UFormField label="Check against format">
          <USelect v-model="deckFormat" :items="formatItems" class="w-full" />
        </UFormField>
      </div>
      <UFormField label="Deck list" :help="fileName ? `Loaded from ${fileName}` : undefined">
        <UTextarea
          v-model="text"
          :rows="9"
          autoresize
          :maxrows="16"
          class="w-full font-mono"
          placeholder="Paste the deck list here…"
          data-testid="import-text"
        />
      </UFormField>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <label
          class="inline-flex cursor-pointer items-center gap-2 text-sm text-muted hover:text-highlighted"
        >
          <UIcon name="i-fas-upload" class="size-4" aria-hidden="true" />
          <span class="underline underline-offset-2">Or choose a file</span>
          <input
            type="file"
            class="sr-only"
            accept=".txt,.json,.o8d,.xml,text/plain,application/json"
            @change="onFile"
          />
        </label>
        <UButton
          type="submit"
          icon="i-fas-download"
          label="Read deck list"
          :loading="busy"
          data-testid="import-submit"
        />
      </div>
    </form>

    <div v-else class="space-y-4" data-testid="import-result">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <p class="font-semibold text-highlighted">
          {{ result.deck.name || 'Untitled deck' }}
        </p>
        <p class="font-mono text-sm text-muted">
          {{ cardCount }} cards read · {{ result.validation.counts.total }} towards the minimum
        </p>
      </div>

      <UAlert
        v-if="result.unresolved.length"
        color="warning"
        variant="subtle"
        icon="i-fas-triangle-exclamation"
        :title="`${result.unresolved.length} ${result.unresolved.length === 1 ? 'line' : 'lines'} not recognised`"
        data-testid="import-unresolved"
      >
        <template #description>
          <p class="mb-2">These were left out. Add the right cards in the builder.</p>
          <ul class="space-y-0.5 font-mono text-sm">
            <li v-for="(line, i) in result.unresolved" :key="i">
              {{ line.quantity }}× {{ line.name }}
            </li>
          </ul>
        </template>
      </UAlert>
      <UAlert
        v-else
        color="success"
        variant="subtle"
        icon="i-fas-circle-check"
        title="Every card was recognised"
      />

      <ul v-if="result.notes.length" class="list-disc space-y-1 ps-5 text-sm text-muted">
        <li v-for="(note, i) in result.notes" :key="i">{{ note }}</li>
      </ul>

      <div v-if="result.validation.errors.length" class="text-sm">
        <p class="font-semibold text-highlighted">Still to fix after importing:</p>
        <ul class="mt-1 space-y-0.5 text-muted">
          <li v-for="(issue, i) in result.validation.errors.slice(0, 5)" :key="i">
            <span class="text-error">{{ issueTitle(issue.code) }}:</span> {{ issue.message }}
          </li>
          <li v-if="result.validation.errors.length > 5">
            …and {{ result.validation.errors.length - 5 }} more.
          </li>
        </ul>
      </div>

      <div class="flex flex-wrap justify-end gap-2">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-fas-arrow-left"
          label="Try another list"
          @click="result = null"
        />
        <UButton
          icon="i-fas-pen-to-square"
          label="Open in the builder"
          :loading="opening"
          data-testid="import-open"
          @click="open"
        />
      </div>
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-fas-circle-xmark"
      :title="error"
      role="alert"
    />
  </div>
</template>
