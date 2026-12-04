<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { Deck, DeckValidation } from '#shared/api/decks'
import { FORMAT_LABELS, validationSummary } from '~/utils/deck-rules'

/**
 * The deck builder: card browser on the left, the deck and its live check on the right; on
 * small screens the three are tabs. Saving, publishing, copying and deleting live here.
 */
const builder = useDeckBuilder()
const { loggedIn, signIn } = useUser()
const toast = useToast()
const route = useRoute()

const draft = computed(() => builder.draft.value!)
const isSaved = computed(() => !!draft.value.key)
const isPublished = computed(() => draft.value.visibility === 'published')

onMounted(() => void builder.loadFormat(draft.value.format))

// --- the server's verdict (authoritative on save) ---------------------------------------------
const serverCheck = ref<{ snapshot: string; validation: DeckValidation } | null>(null)
const snapshot = computed(() => JSON.stringify(builder.draftBody()))
const shownValidation = computed(() =>
  serverCheck.value && serverCheck.value.snapshot === snapshot.value
    ? serverCheck.value.validation
    : builder.validation.value,
)
const shownSource = computed(() =>
  serverCheck.value && serverCheck.value.snapshot === snapshot.value ? 'server' : 'local',
)
const minimum = computed(() => builder.rulesFormat.value.minimumDeckSize)

// --- notices ------------------------------------------------------------------------------------
function notice(message: string) {
  toast.add({ title: message, icon: 'i-fas-triangle-exclamation', color: 'warning' })
}
function fail(title: string, error: unknown) {
  const problem = toProblem(error)
  toast.add({ title, description: problemMessage(problem), color: 'error', duration: 8000 })
}

// --- saving -------------------------------------------------------------------------------------
const saving = ref(false)
const signInOpen = ref(false)

async function checkOnServer(): Promise<DeckValidation | null> {
  const body = builder.draftBody()
  try {
    const validation = await $fetch<DeckValidation>('/api/v1/decks/validate', {
      method: 'POST',
      body,
    })
    serverCheck.value = { snapshot: JSON.stringify(body), validation }
    return validation
  } catch {
    return null
  }
}

async function save(): Promise<Deck | null> {
  if (!loggedIn.value) {
    builder.persist()
    signInOpen.value = true
    return null
  }
  if (!draft.value.name.trim()) {
    notice('Give the deck a name before saving.')
    return null
  }
  saving.value = true
  try {
    await checkOnServer()
    let deck: Deck
    if (draft.value.key) {
      deck = (
        await $fetch<{ deck: Deck }>(`/api/v1/decks/${encodeURIComponent(draft.value.key)}`, {
          method: 'PATCH',
          body: builder.updateBody(),
        })
      ).deck
    } else {
      deck = (
        await $fetch<{ deck: Deck }>('/api/v1/decks', {
          method: 'POST',
          body: builder.createBody(),
        })
      ).deck
    }
    builder.markSaved(deck)
    serverCheck.value = { snapshot: snapshot.value, validation: deck.validation }
    toast.add({
      title: 'Deck saved',
      description: deck.validation.valid
        ? 'The deck is legal.'
        : `Saved privately: ${validationSummary(deck.validation)}.`,
      icon: 'i-fas-floppy-disk',
      color: 'success',
    })
    if (route.path !== `/builder/${deck.key}`) {
      await navigateTo(`/builder/${deck.key}`, { replace: true })
    }
    return deck
  } catch (e) {
    const problem = toProblem(e)
    if (problem.status === 409) {
      toast.add({
        title: 'A published deck must stay legal',
        description: 'Fix the problems listed, or unpublish the deck to save it as a draft.',
        color: 'error',
        duration: 8000,
      })
    } else fail('The deck could not be saved', e)
    return null
  } finally {
    saving.value = false
  }
}

// Ctrl/Cmd+S saves.
defineShortcuts({ meta_s: { handler: () => void save(), usingInput: true } })

const publishing = ref(false)
async function setPublished(publish: boolean) {
  if (draft.value.dirty || !draft.value.key) {
    const saved = await save()
    if (!saved) return
  }
  publishing.value = true
  try {
    const { deck } = await $fetch<{ deck: Deck }>(
      `/api/v1/decks/${encodeURIComponent(draft.value.key!)}/${publish ? 'publish' : 'unpublish'}`,
      { method: 'POST' },
    )
    builder.markSaved(deck)
    toast.add({
      title: publish ? 'Deck published' : 'Deck unpublished',
      description: publish
        ? 'Anyone can now find it in the deck archive.'
        : 'Only you can see it now.',
      color: 'success',
      icon: publish ? 'i-fas-flag' : 'i-fas-eye-slash',
    })
  } catch (e) {
    const problem = toProblem(e)
    if (problem.status === 409) {
      toast.add({
        title: 'Only legal decks can be published',
        description: 'Fix the errors in the deck check first.',
        color: 'error',
      })
    } else fail('That did not work', e)
  } finally {
    publishing.value = false
  }
}

async function copyDeck() {
  if (!draft.value.key) return
  if (!loggedIn.value) return signIn()
  try {
    const { deck } = await $fetch<{ deck: Deck }>(
      `/api/v1/decks/${encodeURIComponent(draft.value.key)}/copy`,
      { method: 'POST' },
    )
    builder.loadDeck(deck)
    toast.add({ title: 'Copy made', description: `Now editing “${deck.name}”.`, color: 'success' })
    await navigateTo(`/builder/${deck.key}`)
  } catch (e) {
    fail('The deck could not be copied', e)
  }
}

const deleteOpen = ref(false)
const deleting = ref(false)
async function deleteDeck() {
  if (!draft.value.key) return
  deleting.value = true
  try {
    await $fetch(`/api/v1/decks/${encodeURIComponent(draft.value.key)}`, { method: 'DELETE' })
    builder.discard()
    deleteOpen.value = false
    toast.add({ title: 'Deck deleted', color: 'success' })
    await navigateTo('/me/decks')
  } catch (e) {
    fail('The deck could not be deleted', e)
  } finally {
    deleting.value = false
  }
}

const discardOpen = ref(false)
function discardDraft() {
  builder.discard()
  discardOpen.value = false
  return navigateTo('/builder')
}

const moreItems = computed<DropdownMenuItem[][]>(() => [
  [
    ...(isSaved.value
      ? [
          {
            label: 'View deck page',
            icon: 'i-fas-eye',
            to: `/decks/${draft.value.key}`,
          },
          { label: 'Make a copy', icon: 'i-far-copy', onSelect: () => void copyDeck() },
        ]
      : []),
    {
      label: 'Check with the server',
      icon: 'i-fas-circle-check',
      onSelect: () => void checkOnServer(),
    },
  ],
  [
    isSaved.value
      ? {
          label: 'Delete deck…',
          icon: 'i-fas-trash',
          color: 'error' as const,
          onSelect: () => (deleteOpen.value = true),
        }
      : {
          label: 'Discard draft…',
          icon: 'i-fas-trash',
          color: 'error' as const,
          onSelect: () => (discardOpen.value = true),
        },
  ],
])

// --- mobile tabs ----------------------------------------------------------------------------
const tab = ref<'cards' | 'deck' | 'check'>('cards')
const tabItems = computed(() => [
  { label: 'Cards', value: 'cards', icon: 'i-fas-layer-group' },
  {
    label: `Deck ${shownValidation.value?.counts.total ?? 0}/${minimum.value}`,
    value: 'deck',
    icon: 'i-fas-book',
  },
  {
    label: shownValidation.value?.valid
      ? 'Check'
      : `Check (${shownValidation.value?.errors.length ?? 0})`,
    value: 'check',
    icon: shownValidation.value?.valid ? 'i-fas-circle-check' : 'i-fas-triangle-exclamation',
  },
])

function focusCard(slug: string) {
  tab.value = 'deck'
  nextTick(() => {
    const el = document.querySelector<HTMLElement>(
      `[data-testid="deck-panel"] [data-slug="${slug}"]`,
    )
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    el?.classList.add('flash')
    setTimeout(() => el?.classList.remove('flash'), 1200)
  })
}

const signInRedirect = computed(() => route.fullPath)
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-6 sm:px-6 lg:px-8" data-testid="deck-builder">
    <!-- Toolbar -->
    <header class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
      <div class="min-w-0 flex-1">
        <p class="eyebrow flex items-center gap-2">
          Deck builder
          <span v-if="draft.dirty" class="text-warning normal-case tracking-normal"
            >· Unsaved changes</span
          >
          <span v-else-if="isSaved" class="text-success normal-case tracking-normal">· Saved</span>
        </p>
        <h1 class="stencil truncate text-2xl sm:text-3xl">{{ draft.name || 'Untitled deck' }}</h1>
        <p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
          <UBadge
            :color="isPublished ? 'success' : 'neutral'"
            variant="subtle"
            size="sm"
            :icon="isPublished ? 'i-fas-flag' : 'i-fas-eye-slash'"
            :label="
              isPublished ? 'Published' : draft.visibility === 'unlisted' ? 'Unlisted' : 'Private'
            "
          />
          <span>{{ FORMAT_LABELS[draft.format] }} format</span>
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <UButton
          size="sm"
          icon="i-fas-floppy-disk"
          :label="isSaved ? 'Save' : 'Save deck'"
          :loading="saving"
          data-testid="save-deck"
          @click="save"
        />
        <UButton
          v-if="isSaved && !isPublished"
          size="sm"
          color="secondary"
          icon="i-fas-flag"
          label="Publish"
          :loading="publishing"
          :disabled="!shownValidation?.valid"
          :title="shownValidation?.valid ? undefined : 'Only legal decks can be published'"
          @click="setPublished(true)"
        />
        <UButton
          v-else-if="isPublished"
          size="sm"
          color="neutral"
          variant="outline"
          icon="i-fas-eye-slash"
          label="Unpublish"
          :loading="publishing"
          @click="setPublished(false)"
        />
        <DeckExportMenu v-if="isSaved && !draft.dirty" :deck-key="draft.key!" size="sm" />
        <UDropdownMenu :items="moreItems" :content="{ align: 'end' }">
          <UButton
            size="sm"
            color="neutral"
            variant="outline"
            icon="i-fas-ellipsis"
            aria-label="More actions"
          />
        </UDropdownMenu>
      </div>
    </header>

    <!-- Mobile tabs -->
    <div
      class="sticky top-(--ui-header-height) z-20 -mx-4 mb-4 bg-default/90 px-4 py-2 backdrop-blur lg:hidden"
    >
      <UTabs
        v-model="tab"
        :items="tabItems"
        :content="false"
        size="sm"
        class="w-full"
        :ui="{ list: 'w-full', trigger: 'flex-1' }"
        data-testid="builder-tabs"
      />
    </div>

    <div
      class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,29rem)]"
    >
      <div class="min-w-0" :class="tab === 'cards' ? '' : 'max-lg:hidden'">
        <BuilderCardBrowser @notice="notice" />
      </div>

      <aside
        class="deck-column lg:sticky lg:top-[calc(var(--ui-header-height)+1rem)] lg:max-h-[calc(100dvh-var(--ui-header-height)-2rem)] lg:overflow-y-auto"
        :class="tab === 'cards' ? 'max-lg:hidden' : ''"
        aria-label="Your deck"
      >
        <div
          class="z-10 lg:sticky lg:top-0 lg:pb-3"
          :class="tab === 'check' ? '' : 'max-lg:hidden'"
        >
          <BuilderValidityPanel
            :validation="shownValidation"
            :minimum="minimum"
            :source="shownSource"
            :compact="false"
            @focus-card="focusCard"
          />
        </div>
        <PlatePanel :rivets="false" :class="tab === 'deck' ? '' : 'max-lg:hidden'">
          <BuilderDeckPanel @notice="notice" />
        </PlatePanel>
      </aside>
    </div>

    <!-- Sign in to save -->
    <UModal
      v-model:open="signInOpen"
      title="Sign in to save your deck"
      description="Your draft is kept in this browser while you sign in or create an account."
    >
      <template #body>
        <div class="flex flex-wrap gap-2">
          <UButton
            :to="{ path: '/sign-in', query: { redirect: signInRedirect } }"
            icon="i-fas-right-to-bracket"
            label="Sign in"
          />
          <UButton
            :to="{ path: '/register', query: { redirect: signInRedirect } }"
            color="neutral"
            variant="outline"
            icon="i-fas-user-plus"
            label="Create an account"
          />
        </div>
      </template>
    </UModal>

    <!-- Delete confirmation -->
    <UModal
      v-model:open="deleteOpen"
      title="Delete this deck?"
      :description="`“${draft.name}” will be deleted for good, with its likes and comments.`"
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Keep it" @click="deleteOpen = false" />
          <UButton
            color="error"
            icon="i-fas-trash"
            label="Delete deck"
            :loading="deleting"
            data-testid="confirm-delete"
            @click="deleteDeck"
          />
        </div>
      </template>
    </UModal>

    <UModal
      v-model:open="discardOpen"
      title="Discard this draft?"
      description="The unsaved deck in this browser will be thrown away."
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Keep it" @click="discardOpen = false" />
          <UButton color="error" icon="i-fas-trash" label="Discard" @click="discardDraft" />
        </div>
      </template>
    </UModal>
  </div>
</template>

<style scoped>
.deck-column :deep(.flash) {
  animation: flash 1.2s ease-out;
}
@keyframes flash {
  0%,
  40% {
    background: rgb(159 232 255 / 0.25);
  }
}
</style>
