<script setup lang="ts">
import {
  buildLibrary,
  drawOne,
  mulligan,
  newHand,
  type DrawCard,
  type HandState,
} from '~/utils/sample-hand'

/**
 * Draws sample opening hands from a deck: new hand, mulligan (once, as the rules allow) and
 * draw one. The warlord, pledge and synapse unit start set aside, so they are never drawn.
 */
const props = withDefaults(
  defineProps<{
    lines: { quantity: number; card: DrawCard }[]
    setAside?: string[]
    handSize?: number
  }>(),
  { setAside: () => [], handSize: 7 },
)

const library = computed(() => buildLibrary(props.lines, new Set(props.setAside)))
const state = ref<HandState | null>(null)

function deal() {
  state.value = newHand(library.value, props.handSize)
}
function redo() {
  if (state.value) state.value = mulligan(state.value)
}
function draw() {
  if (state.value) state.value = drawOne(state.value)
}
onMounted(deal)
watch(library, deal)
</script>

<template>
  <div class="space-y-4" data-testid="sample-hand">
    <div class="flex flex-wrap items-center gap-2">
      <UButton icon="i-fas-dice" label="New hand" @click="deal" />
      <UButton
        color="neutral"
        variant="outline"
        icon="i-fas-rotate-left"
        label="Mulligan"
        :disabled="!state || state.mulligans > 0"
        :title="state && state.mulligans > 0 ? 'Each player may mulligan once' : undefined"
        @click="redo"
      />
      <UButton
        color="neutral"
        variant="outline"
        icon="i-fas-plus"
        label="Draw 1"
        :disabled="!state || state.library.length === 0"
        @click="draw"
      />
      <p v-if="state" class="ms-auto font-mono text-sm text-muted" aria-live="polite">
        {{ state.hand.length }} in hand · {{ state.library.length }} left in deck
        <template v-if="state.mulligans"> · mulliganed</template>
      </p>
    </div>
    <ClientOnly>
      <ul v-if="state" class="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        <li v-for="(card, i) in state.hand" :key="`${i}-${card.slug}`" class="hand-card">
          <NuxtLink :to="`/cards/${card.slug}`" class="block">
            <CardImage
              :slug="card.slug"
              :name="card.name"
              sizes="(min-width: 1024px) 150px, 30vw"
              eager
            />
          </NuxtLink>
        </li>
      </ul>
    </ClientOnly>
    <p v-if="props.setAside.length" class="text-xs text-dimmed">
      Set aside at the start (never drawn): the warlord, plus the pledge and synapse unit if the
      deck has them.
    </p>
  </div>
</template>

<style scoped>
.hand-card {
  animation: deal 0.25s ease-out both;
}
@keyframes deal {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .hand-card {
    animation: none;
  }
}
</style>
