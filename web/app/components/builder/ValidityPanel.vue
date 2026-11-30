<script setup lang="ts">
import { issueTitle } from '~/utils/deck-rules'

interface Issue {
  code: string
  severity: 'error' | 'warning'
  message: string
  card?: string
}

/**
 * The builder's deck check: a cogitator readout of the deck size against the minimum, then
 * every error and warning from the rules engine with a short heading.
 */
const props = withDefaults(
  defineProps<{
    validation: {
      valid: boolean
      errors: Issue[]
      warnings: Issue[]
      counts: { total: number; main: number; signature: number }
    } | null
    minimum?: number
    /** Where the verdict came from: the browser or the server's check on save. */
    source?: 'local' | 'server'
    pending?: boolean
    compact?: boolean
  }>(),
  { minimum: 50, source: 'local', pending: false, compact: false },
)
const emit = defineEmits<{ focusCard: [slug: string] }>()

const total = computed(() => props.validation?.counts.total ?? 0)
const percent = computed(() => Math.min(100, Math.round((total.value / props.minimum) * 100)))
const status = computed(() => {
  if (!props.validation) return { label: 'Awaiting deck', tone: 'idle' as const }
  if (props.pending) return { label: 'Checking…', tone: 'idle' as const }
  return props.validation.valid
    ? { label: 'Deck is legal', tone: 'ok' as const }
    : { label: 'Deck is not legal yet', tone: 'bad' as const }
})
</script>

<template>
  <section
    class="validity cogitator text-sm"
    data-tone="green"
    aria-labelledby="validity-heading"
    data-testid="validity-panel"
  >
    <div class="p-4">
      <h2
        id="validity-heading"
        class="mb-2 flex items-center justify-between gap-2 border-b border-current/30 pb-1.5 text-xs tracking-[0.2em] uppercase"
      >
        <span>&gt; Deck check</span>
        <span class="opacity-70 tracking-[0.12em]">{{
          props.source === 'server' ? 'Confirmed by server' : 'Live'
        }}</span>
      </h2>

      <div class="flex items-end justify-between gap-3">
        <p class="font-mono leading-none" aria-live="polite">
          <span class="text-3xl tabular-nums" data-testid="validity-total">{{ total }}</span>
          <span class="text-base opacity-70"> / {{ props.minimum }}</span>
          <span class="sr-only"> cards towards the minimum</span>
        </p>
        <p
          class="flex items-center gap-1.5 text-xs tracking-wider uppercase"
          :class="status.tone === 'bad' ? 'text-crimson-300' : ''"
          data-testid="validity-status"
        >
          <UIcon
            :name="
              status.tone === 'ok'
                ? 'i-fas-circle-check'
                : status.tone === 'bad'
                  ? 'i-fas-triangle-exclamation'
                  : 'i-fas-hourglass-half'
            "
            class="size-4"
            aria-hidden="true"
          />
          {{ status.label }}
        </p>
      </div>
      <div
        class="mt-2 h-1.5 overflow-hidden rounded-full bg-current/15"
        role="progressbar"
        :aria-valuenow="total"
        aria-valuemin="0"
        :aria-valuemax="props.minimum"
        aria-label="Deck size"
      >
        <div class="h-full bg-current transition-[width]" :style="{ width: `${percent}%` }" />
      </div>
      <p v-if="props.validation && !props.compact" class="mt-1.5 text-xs opacity-70">
        {{ props.validation.counts.main }} main · {{ props.validation.counts.signature }} signature
        squad
      </p>

      <template v-if="props.validation">
        <ul
          v-if="props.validation.errors.length || props.validation.warnings.length"
          class="mt-3 space-y-2"
          data-testid="validity-issues"
        >
          <li
            v-for="issue in [...props.validation.errors, ...props.validation.warnings]"
            :key="`${issue.code}-${issue.card ?? ''}-${issue.message}`"
            class="issue"
            :data-severity="issue.severity"
            :data-code="issue.code"
          >
            <p class="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase">
              <UIcon
                :name="
                  issue.code === 'card.banned'
                    ? 'i-fas-ban'
                    : issue.severity === 'error'
                      ? 'i-fas-circle-xmark'
                      : 'i-fas-triangle-exclamation'
                "
                class="size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span class="sr-only">{{ issue.severity === 'error' ? 'Error:' : 'Warning:' }}</span>
              {{ issueTitle(issue.code) }}
            </p>
            <p class="mt-0.5 font-sans text-[0.82rem] leading-snug opacity-90">
              {{ issue.message }}
            </p>
            <button
              v-if="issue.card && !props.compact"
              type="button"
              class="mt-0.5 text-[0.7rem] tracking-wider uppercase underline underline-offset-2 opacity-70 hover:opacity-100"
              @click="emit('focusCard', issue.card)"
            >
              Show card
            </button>
          </li>
        </ul>
        <p v-else class="mt-3 text-xs opacity-80">&gt; No faults detected. The Emperor approves.</p>
      </template>
    </div>
  </section>
</template>

<style scoped>
.issue {
  border-inline-start: 2px solid currentColor;
  padding-inline-start: 0.6rem;
}
.issue[data-severity='error'] {
  border-color: var(--color-crimson-400, #e05252);
}
.issue[data-severity='error'] > p:first-child {
  color: var(--color-crimson-300, #f08a8a);
}
.issue[data-severity='warning'] {
  border-color: var(--color-amber-400, #e0a030);
}
.issue[data-severity='warning'] > p:first-child {
  color: var(--color-amber-300, #f0c060);
}
</style>
