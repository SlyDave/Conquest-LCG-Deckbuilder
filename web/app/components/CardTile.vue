<script setup lang="ts">
import type { CardSummary } from '#shared/api/cards'

/**
 * A card in the search grid: image, name, an official/unofficial tag and a banned marker,
 * linking to the card page.
 */
const props = defineProps<{ card: CardSummary; eager?: boolean }>()
</script>

<template>
  <NuxtLink
    :to="`/cards/${props.card.slug}`"
    class="card-tile group block rounded-(--ui-radius) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plasma-300"
    :data-slug="props.card.slug"
  >
    <div class="relative transition-transform duration-150 group-hover:-translate-y-1">
      <CardImage
        :slug="props.card.slug"
        :name="props.card.name"
        :eager="props.eager"
        sizes="(min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
      />
      <BannedMarker v-if="props.card.banned" class="absolute top-2 right-2" />
      <ReleaseBadge
        :cycle="props.card.cycle"
        compact
        inert
        size="xs"
        class="absolute bottom-2 left-2 shadow-md"
      />
    </div>
    <p
      class="mt-2 flex items-start gap-1.5 text-sm leading-snug font-semibold text-highlighted group-hover:text-primary"
    >
      <FactionGlyph
        :faction="props.card.faction"
        decorative
        class="mt-0.5 size-3.5 shrink-0"
        :style="{ color: `var(--color-faction-${props.card.faction})` }"
      />
      <span class="min-w-0">{{ props.card.name }}</span>
    </p>
    <p class="mt-0.5 ps-5 text-xs text-muted">
      {{ props.card.pack.name }}
      <span class="sr-only">{{
        props.card.cycle.official
          ? '(official Fantasy Flight Games card)'
          : `(unofficial ${props.card.cycle.source ?? 'fan-made'} card)`
      }}</span>
    </p>
  </NuxtLink>
</template>
