<script setup lang="ts">
import type { CardDetail } from '#shared/api/cards'

type Faq = CardDetail['faqs'][number]

/** One FAQ entry: question, Markdown answer and the cards or planets it also concerns. */
const props = defineProps<{ faq: Faq; currentSlug?: string }>()
const related = computed(() => props.faq.related.filter((r) => r.slug !== props.currentSlug))
</script>

<template>
  <article class="space-y-2">
    <h3 class="flex gap-2 font-sans! text-base font-semibold! tracking-normal! text-highlighted">
      <UIcon name="i-far-circle-question" class="mt-1 size-4 shrink-0 text-gilt-400" />
      <span class="min-w-0 [overflow-wrap:anywhere]">{{ props.faq.question }}</span>
    </h3>
    <MarkdownLite :text="props.faq.answer" class="ps-6 text-toned" />
    <p v-if="related.length" class="ps-6 text-xs text-muted">
      See also:
      <template v-for="(r, i) in related" :key="`${r.kind}-${r.slug}`">
        <NuxtLink
          :to="r.kind === 'card' ? `/cards/${r.slug}` : `/planets/${r.slug}`"
          class="font-semibold text-primary hover:underline"
          >{{ r.name }}</NuxtLink><template v-if="i < related.length - 1">, </template>
      </template>
    </p>
  </article>
</template>
