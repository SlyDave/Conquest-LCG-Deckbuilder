<script setup lang="ts">
import type { Deck } from '#shared/api/decks'
import { FACTION_NAMES } from '#shared/domain'
import { cardImageUrl } from '~/utils/card-images'
import { CARD_TYPE_LABELS } from '~/utils/card-meta'
import { formatDate, issueTitle, tagLabel } from '~/utils/deck-rules'
import { markdownToPlain } from '~/utils/markdown'

const route = useRoute()
const key = computed(() => String(route.params.key ?? ''))
const { loggedIn, signIn } = useUser()
const toast = useToast()

const { data, error, refresh } = await useFetch<{ deck: Deck }>(
  () => `/api/v1/decks/${encodeURIComponent(key.value)}`,
  { key: `deck-${key.value}` },
)
if (error.value || !data.value) {
  const status = error.value?.statusCode ?? 404
  throw createError({
    statusCode: status,
    statusMessage: status === 404 ? 'Deck not found' : 'The deck archive could not be reached',
    fatal: true,
  })
}
const deck = computed(() => data.value!.deck)
const author = computed(() => deck.value.owner.displayName || deck.value.owner.username)
const isPublished = computed(() => deck.value.visibility === 'published')

// --- likes ----------------------------------------------------------------------------------
const likes = ref({ ...deck.value.likes })
watch(
  () => deck.value.likes,
  (l) => (likes.value = { ...l }),
)
const liking = ref(false)
async function toggleLike() {
  if (!loggedIn.value) return signIn()
  liking.value = true
  const was = likes.value
  // Optimistic.
  likes.value = { likedByMe: !was.likedByMe, count: was.count + (was.likedByMe ? -1 : 1) }
  try {
    const state = await $fetch<{ liked: boolean; count: number }>(
      `/api/v1/decks/${encodeURIComponent(key.value)}/like`,
      { method: was.likedByMe ? 'DELETE' : 'PUT' },
    )
    likes.value = { likedByMe: state.liked, count: state.count }
  } catch (e) {
    likes.value = was
    toast.add({ title: 'That did not work', description: toProblem(e).detail, color: 'error' })
  } finally {
    liking.value = false
  }
}

// --- owner and copy actions ------------------------------------------------------------------
const busy = ref<string | null>(null)
async function copy() {
  if (!loggedIn.value) return signIn()
  busy.value = 'copy'
  try {
    const { deck: copyOf } = await $fetch<{ deck: Deck }>(
      `/api/v1/decks/${encodeURIComponent(key.value)}/copy`,
      { method: 'POST' },
    )
    useDeckBuilder().loadDeck(copyOf)
    toast.add({ title: 'Copied to your decks', color: 'success', icon: 'i-far-copy' })
    await navigateTo(`/builder/${copyOf.key}`)
  } catch (e) {
    toast.add({
      title: 'The deck could not be copied',
      description: toProblem(e).detail,
      color: 'error',
    })
  } finally {
    busy.value = null
  }
}
async function setPublished(publish: boolean) {
  busy.value = 'publish'
  try {
    await $fetch(
      `/api/v1/decks/${encodeURIComponent(key.value)}/${publish ? 'publish' : 'unpublish'}`,
      {
        method: 'POST',
      },
    )
    await refresh()
    toast.add({ title: publish ? 'Deck published' : 'Deck unpublished', color: 'success' })
  } catch (e) {
    const p = toProblem(e)
    toast.add({
      title: p.status === 409 ? 'Only legal decks can be published' : 'That did not work',
      description: p.status === 409 ? 'Open the deck in the builder to fix it.' : p.detail,
      color: 'error',
    })
  } finally {
    busy.value = null
  }
}
const deleteOpen = ref(false)
async function remove() {
  busy.value = 'delete'
  try {
    await $fetch(`/api/v1/decks/${encodeURIComponent(key.value)}`, { method: 'DELETE' })
    const builder = useDeckBuilder()
    if (builder.draft.value?.key === key.value) builder.discard()
    toast.add({ title: 'Deck deleted', color: 'success' })
    await navigateTo('/me/decks')
  } catch (e) {
    toast.add({
      title: 'The deck could not be deleted',
      description: toProblem(e).detail,
      color: 'error',
    })
  } finally {
    busy.value = null
    deleteOpen.value = false
  }
}

// --- figures ----
const { data: stats } = useLazyFetch<{ costCurve: { cost: number; count: number }[] }>(
  () => `/api/v1/decks/${encodeURIComponent(key.value)}/stats`,
  { key: `deck-curve-${key.value}`, server: false },
)
const costBars = computed(() => {
  const curve = stats.value?.costCurve ?? []
  if (!curve.length) return []
  const top = Math.max(...curve.map((c) => c.cost))
  return Array.from({ length: top + 1 }, (_, cost) => ({
    label: String(cost),
    value: curve.find((c) => c.cost === cost)?.count ?? 0,
    color: 'var(--color-plasma-400)',
  }))
})

const v = computed(() => deck.value.validation)
const typeRows = computed(() =>
  Object.entries(v.value.counts.byType).map(([type, n]) => ({
    label: CARD_TYPE_LABELS[type as keyof typeof CARD_TYPE_LABELS] ?? type,
    value: n ?? 0,
  })),
)
const readout = computed(() => [
  { label: 'Deck size', value: `${v.value.counts.total} / 50` },
  ...typeRows.value,
  { label: 'Likes', value: likes.value.count },
  { label: 'Comments', value: deck.value.commentCount },
])

// --- SEO ----------------------------------------------------------------------------------
const requestUrl = useRequestURL()
const description = computed(() => {
  const intro = `${deck.value.name}: a ${FACTION_NAMES[deck.value.warlord.faction]} deck led by ${deck.value.warlord.name}, by ${author.value}.`
  const text = deck.value.description ? markdownToPlain(deck.value.description, 140) : ''
  return text ? `${intro} ${text}` : intro
})
const ogImage = computed(() => {
  const path = cardImageUrl(deck.value.warlord.slug, { size: 'full' })
  return path ? new URL(path, requestUrl.origin).href : undefined
})
useSeoMeta({
  title: () => `${deck.value.name} · Conquest Deckbuilder`,
  description: () => description.value,
  ogTitle: () => deck.value.name,
  ogDescription: () => description.value,
  ogImage: () => ogImage.value,
  robots: () => (isPublished.value ? undefined : 'noindex'),
})
</script>

<template>
  <div>
    <!-- Hero -->
    <section
      class="deck-hero metal-texture gilt-edge-b relative overflow-hidden"
      :style="{ '--faction': `var(--color-faction-${deck.warlord.faction})` }"
    >
      <div
        class="relative mx-auto grid max-w-(--ui-container) gap-6 px-4 py-8 sm:px-6 md:grid-cols-[auto_1fr] lg:px-8"
      >
        <div class="mx-auto w-40 sm:w-44 md:mx-0">
          <CardImage
            :slug="deck.warlord.slug"
            :name="deck.warlord.name"
            size="full"
            sizes="176px"
            eager
            class="hero-card"
          />
        </div>
        <div class="min-w-0">
          <p class="eyebrow">
            <NuxtLink to="/decks" class="hover:text-primary">Deck archive</NuxtLink>
            <template v-if="!isPublished">
              · {{ deck.visibility === 'unlisted' ? 'Unlisted' : 'Private' }}</template
            >
          </p>
          <h1 class="stencil mt-1 text-3xl break-words sm:text-4xl" data-testid="deck-name">
            {{ deck.name }}
          </h1>
          <p class="mt-2 text-toned">
            <DeckCardPreview
              :slug="deck.warlord.slug"
              :name="deck.warlord.name"
              :bloodied="deck.warlord.images.bloodied"
            />
            · by
            <NuxtLink
              :to="`/users/${encodeURIComponent(deck.owner.username)}`"
              class="font-semibold text-highlighted hover:text-primary"
              >{{ author }}</NuxtLink
            >
          </p>
          <p class="mt-1 text-sm text-muted">
            <template v-if="deck.publishedAt"
              >Published {{ formatDate(deck.publishedAt) }} ·
            </template>
            Updated {{ formatDate(deck.updatedAt) }}
            <template v-if="deck.copiedFrom">
              · Copied from
              <NuxtLink
                :to="`/decks/${deck.copiedFrom.key}`"
                class="text-primary hover:underline"
                >{{ deck.copiedFrom.name }}</NuxtLink
              >
            </template>
          </p>

          <div class="mt-4 flex flex-wrap items-center gap-2">
            <PuritySeal v-if="v.valid" label="Valid deck" data-testid="valid-seal" />
            <UBadge
              v-else
              color="error"
              variant="subtle"
              icon="i-fas-triangle-exclamation"
              :label="`Not legal · ${v.errors.length} ${v.errors.length === 1 ? 'error' : 'errors'}`"
              data-testid="invalid-badge"
            />
            <FactionChip :faction="deck.warlord.faction" />
            <FactionChip v-if="deck.allyFaction" :faction="deck.allyFaction" />
            <UBadge color="neutral" variant="outline" :label="`${deck.format.name} format`" />
            <UBadge
              v-for="tag in deck.tags"
              :key="tag"
              color="secondary"
              variant="subtle"
              :label="tagLabel(tag)"
            />
          </div>

          <div class="mt-5 flex flex-wrap gap-2">
            <UButton
              :color="likes.likedByMe ? 'error' : 'neutral'"
              :variant="likes.likedByMe ? 'solid' : 'outline'"
              icon="i-fas-heart"
              :label="String(likes.count)"
              :aria-label="
                likes.likedByMe ? `Unlike (${likes.count} likes)` : `Like (${likes.count} likes)`
              "
              :aria-pressed="likes.likedByMe ? 'true' : 'false'"
              :loading="liking"
              :disabled="!isPublished"
              :title="isPublished ? undefined : 'Only published decks can be liked'"
              data-testid="like-button"
              @click="toggleLike"
            />
            <UButton
              :to="`/decks/${deck.key}/stats`"
              color="neutral"
              variant="outline"
              icon="i-fas-chart-simple"
              label="Statistics"
            />
            <DeckExportMenu :deck-key="deck.key" />
            <UButton
              :to="{ path: '/print', query: { deck: deck.key } }"
              color="neutral"
              variant="outline"
              icon="i-fas-print"
              label="Print proxies"
            />
            <UButton
              color="neutral"
              variant="outline"
              icon="i-far-copy"
              label="Copy to my decks"
              :loading="busy === 'copy'"
              @click="copy"
            />
          </div>

          <div
            v-if="deck.isOwner"
            class="mt-3 flex flex-wrap items-center gap-2 border-t border-(--rule-soft) pt-3"
            data-testid="owner-actions"
          >
            <span class="eyebrow me-1">Your deck</span>
            <UButton
              :to="`/builder/${deck.key}`"
              size="sm"
              icon="i-fas-pen-to-square"
              label="Edit"
            />
            <UButton
              v-if="!isPublished"
              size="sm"
              color="secondary"
              icon="i-fas-flag"
              label="Publish"
              :disabled="!v.valid"
              :loading="busy === 'publish'"
              @click="setPublished(true)"
            />
            <UButton
              v-else
              size="sm"
              color="neutral"
              variant="outline"
              icon="i-fas-eye-slash"
              label="Unpublish"
              :loading="busy === 'publish'"
              @click="setPublished(false)"
            />
            <UButton
              size="sm"
              color="error"
              variant="ghost"
              icon="i-fas-trash"
              label="Delete"
              @click="deleteOpen = true"
            />
          </div>
        </div>
      </div>
    </section>

    <div
      class="mx-auto grid max-w-(--ui-container) gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:px-8"
    >
      <div class="min-w-0 space-y-8">
        <PlatePanel title="Deck list" :eyebrow="`${v.counts.total} cards`">
          <DeckCardList :deck="deck" />
        </PlatePanel>

        <PlatePanel v-if="deck.description" title="About this deck" :rivets="false">
          <CommentsSafeMarkdown
            :text="deck.description"
            class="text-toned"
            data-testid="deck-description"
          />
        </PlatePanel>

        <GiltDivider />

        <CommentsCommentThread
          kind="deck"
          :target-key="deck.key"
          :owner-can-moderate="deck.isOwner"
        />
      </div>

      <aside class="space-y-6">
        <CogitatorPanel title="Deck readout" :rows="readout" />
        <PlatePanel v-if="costBars.length" title="Cost curve" :rivets="false">
          <DeckStatBars :bars="costBars" title="Copies by printed cost" unit="copies" />
          <UButton
            :to="`/decks/${deck.key}/stats`"
            size="xs"
            color="neutral"
            variant="link"
            trailing-icon="i-fas-arrow-right"
            label="All statistics and sample hands"
            class="mt-2 -ms-2"
          />
        </PlatePanel>
        <PlatePanel v-if="!v.valid || v.warnings.length" title="Deck check" :rivets="false">
          <ul class="space-y-2 text-sm">
            <li v-for="(issue, i) in [...v.errors, ...v.warnings]" :key="i">
              <p
                class="text-xs font-semibold tracking-wider uppercase"
                :class="issue.severity === 'error' ? 'text-error' : 'text-warning'"
              >
                {{ issueTitle(issue.code) }}
              </p>
              <p class="text-muted">{{ issue.message }}</p>
            </li>
          </ul>
        </PlatePanel>
      </aside>
    </div>

    <UModal
      v-model:open="deleteOpen"
      title="Delete this deck?"
      :description="`“${deck.name}” will be deleted for good, with its likes and comments.`"
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Keep it" @click="deleteOpen = false" />
          <UButton
            color="error"
            icon="i-fas-trash"
            label="Delete deck"
            :loading="busy === 'delete'"
            @click="remove"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>

<style scoped>
.deck-hero {
  background-image:
    radial-gradient(
      40rem 20rem at 10% 0%,
      color-mix(in srgb, var(--faction) 35%, transparent),
      transparent 70%
    ),
    var(--tex-hex), var(--tex-scratches), var(--tex-brushed), var(--tex-noise);
}
html:not(.dark) .deck-hero {
  background-image:
    radial-gradient(
      40rem 20rem at 10% 0%,
      color-mix(in srgb, var(--faction) 20%, transparent),
      transparent 70%
    ),
    var(--tex-noise);
}
.hero-card :deep(img) {
  filter: drop-shadow(0 14px 20px rgb(0 0 0 / 0.55));
}
</style>
