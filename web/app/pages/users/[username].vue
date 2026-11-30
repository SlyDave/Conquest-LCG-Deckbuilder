<script setup lang="ts">
import type { DeckPage } from '#shared/api/decks'
import type { PublicProfile } from '#shared/api/users'
import { formatDate } from '~/utils/deck-rules'

const route = useRoute()
const username = computed(() => String(route.params.username ?? ''))

const { data: profile, error } = await useFetch<PublicProfile>(
  () => `/api/v1/users/${encodeURIComponent(username.value)}`,
  { key: `user-${username.value}` },
)
if (error.value || !profile.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'No such user',
    fatal: true,
  })
}
const p = computed(() => profile.value!)
const { user } = useUser()
const isMe = computed(
  () => !!user.value && user.value.username.toLowerCase() === p.value.username.toLowerCase(),
)

const PAGE_SIZE = 10
const page = ref(1)
const { data: decks, status } = await useFetch<DeckPage>(
  () => `/api/v1/users/${encodeURIComponent(username.value)}/decks`,
  {
    key: `user-decks-${username.value}`,
    query: computed(() => ({ page: page.value, pageSize: PAGE_SIZE, sort: 'published' })),
  },
)
const name = computed(() => p.value.displayName || p.value.username)

useSeoMeta({
  title: () => `${name.value} · Conquest Deckbuilder`,
  description: () =>
    p.value.bio ?? `${name.value} has published ${p.value.publishedDeckCount} Conquest decks.`,
})
</script>

<template>
  <div class="mx-auto max-w-(--ui-container) px-4 pt-8 sm:px-6 lg:px-8">
    <header
      class="profile-head plate metal-texture rivets mb-8 flex flex-wrap items-center gap-6 p-6"
    >
      <UAvatar
        :src="p.avatar ?? undefined"
        :alt="name"
        class="size-24 text-3xl ring-2 ring-gilt-500/60"
      />
      <div class="min-w-0 flex-1">
        <p class="eyebrow">Commander dossier</p>
        <h1 class="stencil text-3xl break-words sm:text-4xl" data-testid="profile-name">
          {{ name }}
        </h1>
        <p class="text-sm text-muted">
          @{{ p.username }} · Enlisted {{ formatDate(p.createdAt) }} ·
          {{ p.publishedDeckCount }} published {{ p.publishedDeckCount === 1 ? 'deck' : 'decks' }}
        </p>
        <p v-if="p.bio" class="mt-3 max-w-2xl whitespace-pre-line text-toned">{{ p.bio }}</p>
      </div>
      <div v-if="isMe" class="flex flex-wrap gap-2">
        <UButton
          to="/account"
          color="neutral"
          variant="outline"
          icon="i-fas-gear"
          label="Edit profile"
        />
        <UButton to="/me/decks" icon="i-fas-book" label="My decks" />
      </div>
    </header>

    <div class="grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <aside class="space-y-6">
        <PlatePanel title="Factions" :rivets="false">
          <ProfileFactionBar :factions="p.stats.factions" />
        </PlatePanel>
        <PlatePanel title="Favourite warlords" :rivets="false">
          <ol v-if="p.stats.topWarlords.length" class="space-y-3" data-testid="top-warlords">
            <li v-for="(w, i) in p.stats.topWarlords" :key="w.slug" class="flex items-center gap-3">
              <span class="w-5 font-mono text-gilt-400">{{ i + 1 }}.</span>
              <div class="w-10 shrink-0">
                <CardImage :slug="w.slug" :name="w.name" sizes="40px" />
              </div>
              <div class="min-w-0 flex-1">
                <NuxtLink
                  :to="`/cards/${w.slug}`"
                  class="font-semibold text-highlighted hover:text-primary"
                  >{{ w.name }}</NuxtLink
                >
                <p class="text-xs text-muted">
                  {{ w.count }} {{ w.count === 1 ? 'deck' : 'decks' }}
                </p>
              </div>
            </li>
          </ol>
          <p v-else class="text-sm text-muted">No decks yet.</p>
        </PlatePanel>
      </aside>

      <section aria-labelledby="profile-decks" class="min-w-0">
        <div class="mb-3 flex items-baseline justify-between border-b border-(--rule-soft) pb-2">
          <h2 id="profile-decks" class="stencil text-xl">
            {{ isMe ? 'Your decks' : 'Published decks' }}
          </h2>
          <span class="font-mono text-sm text-muted">{{ decks?.total ?? 0 }}</span>
        </div>
        <div v-if="!decks && status === 'pending'" class="grid place-items-center py-16">
          <ServoSkullLoader size="sm" />
        </div>
        <p v-else-if="!decks?.items.length" class="py-8 text-muted">
          {{ isMe ? 'You have no decks yet.' : `${name} has not published a deck yet.` }}
        </p>
        <template v-else>
          <ul class="divide-y divide-(--rule-soft)" data-testid="profile-deck-list">
            <li v-for="deck in decks.items" :key="deck.key">
              <DeckRow :deck="deck" :show-owner="false" :show-visibility="isMe" />
            </li>
          </ul>
          <div v-if="decks.total > PAGE_SIZE" class="mt-6 flex justify-center">
            <UPagination v-model:page="page" :items-per-page="PAGE_SIZE" :total="decks.total" />
          </div>
        </template>
      </section>
    </div>
  </div>
</template>
