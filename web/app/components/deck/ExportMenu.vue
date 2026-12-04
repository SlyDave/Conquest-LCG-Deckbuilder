<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

interface DeckExport {
  format: string
  fileName: string
  mediaType: string
  content: string
}

/**
 * Export a saved deck: plain text, a Tabletop Simulator saved object or an OCTGN list, each
 * downloaded as a file; or copy the deck key for the Tabletop Simulator add-on.
 */
const props = withDefaults(
  defineProps<{ deckKey: string; size?: 'xs' | 'sm' | 'md'; block?: boolean }>(),
  { size: 'md', block: false },
)
const toast = useToast()
const ttsOpen = ref(false)
const busy = ref(false)

function download(file: DeckExport) {
  const blob = new Blob([file.content], { type: file.mediaType || 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function exportAs(format: 'text' | 'tts-json' | 'octgn') {
  busy.value = true
  try {
    const file = await $fetch<DeckExport>(
      `/api/v1/decks/${encodeURIComponent(props.deckKey)}/export`,
      { query: { format } },
    )
    download(file)
  } catch (e) {
    toast.add({ title: 'Export failed', description: toProblem(e).detail, color: 'error' })
  } finally {
    busy.value = false
  }
}

async function copyText() {
  try {
    const file = await $fetch<DeckExport>(
      `/api/v1/decks/${encodeURIComponent(props.deckKey)}/export`,
      { query: { format: 'text' } },
    )
    await navigator.clipboard.writeText(file.content)
    toast.add({ title: 'Deck list copied', icon: 'i-fas-check', color: 'success' })
  } catch {
    toast.add({ title: 'Could not copy the deck list', color: 'error' })
  }
}

async function copyKey() {
  try {
    await navigator.clipboard.writeText(props.deckKey)
    toast.add({ title: 'Deck key copied', icon: 'i-fas-check', color: 'success' })
  } catch {
    toast.add({ title: 'Could not copy: select the key and copy it yourself', color: 'warning' })
  }
}

const items: DropdownMenuItem[][] = [
  [
    { label: 'Copy as text', icon: 'i-far-copy', onSelect: () => void copyText() },
    { label: 'Download text (.txt)', icon: 'i-fas-file', onSelect: () => void exportAs('text') },
    {
      label: 'Download for Tabletop Simulator (.json)',
      icon: 'i-fas-download',
      onSelect: () => void exportAs('tts-json'),
    },
    {
      label: 'Download for OCTGN',
      icon: 'i-fas-download',
      onSelect: () => void exportAs('octgn'),
    },
  ],
  [
    {
      label: 'Deck key for Tabletop Simulator…',
      icon: 'i-fas-key',
      onSelect: () => (ttsOpen.value = true),
    },
  ],
]
</script>

<template>
  <div :class="props.block ? 'w-full' : 'inline-flex'">
    <UDropdownMenu :items="items" :content="{ align: 'end' }">
      <UButton
        color="neutral"
        variant="outline"
        icon="i-fas-download"
        trailing-icon="i-fas-chevron-down"
        label="Export"
        :size="props.size"
        :block="props.block"
        :loading="busy"
        data-testid="export-menu"
      />
    </UDropdownMenu>

    <UModal v-model:open="ttsOpen" title="Play this deck in Tabletop Simulator">
      <template #body>
        <div class="space-y-4 text-sm">
          <p class="text-toned">
            The Conquest add-on for Tabletop Simulator loads decks straight from this site by their
            key.
          </p>
          <div class="flex gap-2">
            <UInput
              :model-value="props.deckKey"
              readonly
              class="flex-1 font-mono"
              aria-label="Deck key"
              @focus="($event.target as HTMLInputElement).select()"
            />
            <UButton icon="i-far-copy" label="Copy" @click="copyKey" />
          </div>
          <ol class="list-decimal space-y-1 ps-5 text-muted">
            <li>Load the Conquest table in Tabletop Simulator.</li>
            <li>Find the deck importer on the table and paste the key into it.</li>
            <li>
              Press <strong class="text-highlighted">Import</strong>: the warlord, deck and tokens
              are laid out for you.
            </li>
          </ol>
          <p class="text-xs text-dimmed">
            Anyone with the key can load the deck, even while it is private, so share it with care.
          </p>
        </div>
      </template>
    </UModal>
  </div>
</template>
