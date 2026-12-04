<script setup lang="ts">
/**
 * A card's star rating: the community average, and five buttons to rate it (PUT) or remove
 * your rating (DELETE). Signed-out visitors are sent to sign in.
 */
const props = defineProps<{
  slug: string
  rating: { average: number | null; count: number }
}>()

const { user, loggedIn, signIn } = useUser()
const toast = useToast()
const state = ref({ ...props.rating })
const mine = ref<number | null>(null)
const hover = ref<number | null>(null)
const busy = ref(false)
watch(
  () => props.rating,
  (r) => (state.value = { ...r }),
)

type RatingState = { rating: { average: number | null; count: number }; mine: number | null }
const ratingUrl = computed(() => `/api/v1/cards/${encodeURIComponent(props.slug)}/rating`)

/** Your own stars come from GET …/rating, so they are there again after a reload. */
async function loadMine() {
  if (!loggedIn.value) {
    mine.value = null
    return
  }
  try {
    const result = await $fetch<RatingState>(ratingUrl.value)
    state.value = result.rating
    mine.value = result.mine
  } catch {
    // Leave the average from the card page; the stars still work.
  }
}
onMounted(() => {
  watch([() => user.value?.id, () => props.slug], () => void loadMine(), { immediate: true })
})

const shown = computed(() => hover.value ?? mine.value ?? state.value.average ?? 0)
function starIcon(n: number) {
  const v = shown.value
  return v >= n - 0.25 ? 'i-fas-star' : v >= n - 0.75 ? 'i-fas-star-half-stroke' : 'i-far-star'
}

async function rate(stars: number) {
  if (!loggedIn.value) return signIn()
  busy.value = true
  try {
    const result = await $fetch<RatingState>(ratingUrl.value, { method: 'PUT', body: { stars } })
    state.value = result.rating
    mine.value = result.mine
    toast.add({ title: `You rated it ${stars} out of 5`, icon: 'i-fas-star', color: 'success' })
  } catch (e) {
    toast.add({
      title: 'Your rating was not saved',
      description: toProblem(e).detail,
      color: 'error',
    })
  } finally {
    busy.value = false
  }
}

async function unrate() {
  busy.value = true
  try {
    const result = await $fetch<RatingState>(ratingUrl.value, { method: 'DELETE' })
    state.value = result.rating
    mine.value = null
  } catch (e) {
    toast.add({ title: 'That did not work', description: toProblem(e).detail, color: 'error' })
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="space-y-2" data-testid="rating-widget">
    <div class="flex items-center gap-3">
      <div
        class="flex gap-0.5 text-gilt-400"
        role="radiogroup"
        aria-label="Rate this card"
        @mouseleave="hover = null"
      >
        <button
          v-for="n in 5"
          :key="n"
          type="button"
          role="radio"
          :aria-checked="mine === n ? 'true' : 'false'"
          :aria-label="`${n} ${n === 1 ? 'star' : 'stars'}`"
          :disabled="busy"
          class="rounded-sm p-0.5 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-plasma-300"
          @mouseenter="hover = n"
          @focus="hover = n"
          @blur="hover = null"
          @click="rate(n)"
        >
          <UIcon
            :name="starIcon(n)"
            class="size-5"
            :class="starIcon(n) === 'i-far-star' ? 'opacity-50' : ''"
          />
        </button>
      </div>
      <span class="text-sm text-muted" aria-live="polite">
        <template v-if="state.average === null">Not yet rated</template>
        <template v-else>
          {{ state.average.toFixed(1) }} from {{ state.count }}
          {{ state.count === 1 ? 'rating' : 'ratings' }}
        </template>
      </span>
    </div>
    <p class="flex items-center gap-2 text-xs text-dimmed">
      <template v-if="mine !== null">
        Your rating: {{ mine }}/5
        <UButton
          size="xs"
          color="neutral"
          variant="link"
          label="Remove"
          :disabled="busy"
          @click="unrate"
        />
      </template>
      <template v-else-if="loggedIn">Choose a star to rate this card.</template>
      <template v-else>Sign in to rate this card.</template>
    </p>
  </div>
</template>
