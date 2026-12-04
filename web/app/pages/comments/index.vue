<script setup lang="ts">
import type { Comment } from '#shared/api/community'

interface CommentPage {
  items: Comment[]
  total: number
  page: number
  pageSize: number
}

const route = useRoute()
const PAGE_SIZE = 20
const kind = computed(() =>
  route.query.kind === 'card' || route.query.kind === 'deck' ? route.query.kind : 'all',
)
const page = computed(() => {
  const n = Number(route.query.page)
  return Number.isInteger(n) && n > 0 ? n : 1
})

const { data, status, error, refresh } = await useFetch<CommentPage>('/api/v1/comments/recent', {
  key: 'recent-comments',
  query: computed(() => ({
    page: page.value,
    pageSize: PAGE_SIZE,
    ...(kind.value === 'all' ? {} : { kind: kind.value }),
  })),
})

const KINDS = [
  { label: 'Everything', value: 'all' },
  { label: 'Card reviews', value: 'card' },
  { label: 'Deck comments', value: 'deck' },
] as const
function setKind(value: string) {
  return navigateTo({ path: '/comments', query: value === 'all' ? {} : { kind: value } })
}
const pageTo = (p: number) => ({
  path: '/comments',
  query: { ...(kind.value === 'all' ? {} : { kind: kind.value }), ...(p > 1 ? { page: p } : {}) },
})
const timeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const targetLink = (c: Comment) =>
  c.target.kind === 'card' ? `/cards/${c.target.key}` : `/decks/${c.target.key}`

useSeoMeta({
  title: 'Recent comments · Conquest Deckbuilder',
  description: 'The latest card reviews and deck comments from the Conquest community.',
})
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 pt-8 sm:px-6 lg:px-8">
    <header class="mb-6">
      <p class="eyebrow">Vox traffic</p>
      <h1 class="stencil text-3xl sm:text-4xl">Recent comments</h1>
    </header>

    <div class="mb-5 flex" role="group" aria-label="Show">
      <UButton
        v-for="(k, i) in KINDS"
        :key="k.value"
        size="sm"
        :color="kind === k.value ? 'primary' : 'neutral'"
        :variant="kind === k.value ? 'solid' : 'outline'"
        :label="k.label"
        :aria-pressed="kind === k.value ? 'true' : 'false'"
        :class="[i > 0 ? 'rounded-s-none' : '', i < KINDS.length - 1 ? 'rounded-e-none' : '']"
        @click="setKind(k.value)"
      />
    </div>

    <PlatePanel v-if="error" title="Transmission lost" :rivets="false">
      <UButton
        icon="i-fas-rotate-left"
        label="Try again"
        color="neutral"
        variant="outline"
        @click="() => refresh()"
      />
    </PlatePanel>
    <div v-else-if="!data && status === 'pending'" class="grid place-items-center py-20">
      <ServoSkullLoader />
    </div>
    <p v-else-if="!data?.items.length" class="py-10 text-center text-muted">No comments yet.</p>
    <ol v-else class="space-y-4" data-testid="recent-comments">
      <li v-for="c in data.items" :key="c.id" class="plate px-4 py-3">
        <header class="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <UAvatar
            :src="c.author?.avatar ?? undefined"
            :alt="c.author?.displayName || c.author?.username"
            size="xs"
          />
          <NuxtLink
            v-if="c.author"
            :to="`/users/${encodeURIComponent(c.author.username)}`"
            class="font-semibold text-highlighted hover:text-primary"
            >{{ c.author.displayName || c.author.username }}</NuxtLink
          >
          <span class="text-muted">on</span>
          <UIcon
            :name="c.target.kind === 'card' ? 'i-fas-layer-group' : 'i-fas-book'"
            class="size-3.5 text-gilt-400"
            :aria-label="c.target.kind === 'card' ? 'Card' : 'Deck'"
          />
          <NuxtLink :to="targetLink(c)" class="font-semibold text-primary hover:underline">{{
            c.target.name
          }}</NuxtLink>
          <time :datetime="c.createdAt" class="ms-auto text-xs text-muted">{{
            timeFormat.format(new Date(c.createdAt))
          }}</time>
        </header>
        <CommentsSafeMarkdown :text="c.body ?? ''" class="line-clamp-6 text-sm text-toned" />
      </li>
    </ol>
    <div v-if="(data?.total ?? 0) > PAGE_SIZE" class="mt-8 flex justify-center">
      <UPagination :page="page" :items-per-page="PAGE_SIZE" :total="data!.total" :to="pageTo" />
    </div>
  </div>
</template>
