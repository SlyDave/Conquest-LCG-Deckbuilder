<script setup lang="ts">
import type { DeckSummary } from '#shared/api/decks'
import { FORMAT_LABELS, formatDate, tagLabel } from '~/utils/deck-rules'

/** One deck in a list: warlord art, name, factions, tags, author, likes and date. */
const props = withDefaults(
  defineProps<{
    deck: DeckSummary
    showOwner?: boolean
    showVisibility?: boolean
    compact?: boolean
  }>(),
  { showOwner: true, showVisibility: false, compact: false },
)
const date = computed(() => formatDate(props.deck.publishedAt ?? props.deck.updatedAt))
const author = computed(() => props.deck.owner.displayName || props.deck.owner.username)
</script>

<template>
  <article
    class="deck-row group relative flex items-center gap-4 py-3"
    :style="{ '--faction': `var(--color-faction-${props.deck.warlord.faction})` }"
    :data-key="props.deck.key"
  >
    <div
      class="deck-row__art shrink-0 overflow-hidden rounded-(--ui-radius)"
      :class="props.compact ? 'w-11' : 'w-14 sm:w-16'"
    >
      <CardImage :slug="props.deck.warlord.slug" :name="props.deck.warlord.name" sizes="64px" />
    </div>
    <div class="min-w-0 flex-1">
      <h3
        class="truncate font-semibold text-highlighted"
        :class="props.compact ? 'text-sm' : 'text-base sm:text-lg'"
      >
        <NuxtLink
          :to="`/decks/${props.deck.key}`"
          class="after:absolute after:inset-0 group-hover:text-primary focus-visible:outline-none"
          >{{ props.deck.name }}</NuxtLink
        >
      </h3>
      <p class="truncate text-sm text-muted">
        {{ props.deck.warlord.name }}
        <template v-if="props.showOwner">
          · by
          <NuxtLink
            :to="`/users/${encodeURIComponent(props.deck.owner.username)}`"
            class="relative z-10 text-toned hover:text-primary hover:underline"
            >{{ author }}</NuxtLink
          >
        </template>
        <template v-if="date && !props.compact"> · {{ date }}</template>
      </p>
      <div v-if="!props.compact" class="mt-1.5 flex flex-wrap items-center gap-1.5">
        <FactionChip :faction="props.deck.warlord.faction" size="sm" />
        <FactionChip
          v-if="props.deck.allyFaction"
          :faction="props.deck.allyFaction"
          size="sm"
          icon-only
        />
        <UBadge
          color="neutral"
          variant="outline"
          size="sm"
          :label="FORMAT_LABELS[props.deck.format]"
        />
        <UBadge
          v-for="tag in props.deck.tags"
          :key="tag"
          color="secondary"
          variant="subtle"
          size="sm"
          :label="tagLabel(tag)"
        />
        <UBadge
          v-if="props.showVisibility && props.deck.visibility !== 'published'"
          color="neutral"
          variant="subtle"
          size="sm"
          icon="i-fas-eye-slash"
          :label="props.deck.visibility === 'unlisted' ? 'Unlisted' : 'Private'"
        />
      </div>
    </div>
    <p
      class="flex shrink-0 items-center gap-1.5 font-mono text-sm text-toned"
      :aria-label="`${props.deck.likeCount} ${props.deck.likeCount === 1 ? 'like' : 'likes'}`"
    >
      <UIcon name="i-fas-heart" class="size-3.5 text-crimson-400" aria-hidden="true" />
      {{ props.deck.likeCount }}
    </p>
  </article>
</template>

<style scoped>
.deck-row__art {
  box-shadow:
    0 0 0 1px rgb(0 0 0 / 0.5),
    -3px 0 0 var(--faction);
}
</style>
