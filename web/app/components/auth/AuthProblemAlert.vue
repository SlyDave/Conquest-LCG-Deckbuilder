<script setup lang="ts">
import type { ClientProblem } from '~/utils/problem'

/** Form-level error from the API (bad credentials, rate limiting, server faults). */
const props = defineProps<{ problem: ClientProblem | null }>()
const message = computed(() => (props.problem ? problemMessage(props.problem) : ''))
const title = computed(() => {
  if (!props.problem) return ''
  if (props.problem.status === 429) return 'Slow down'
  if (props.problem.status === 401) return 'Sign-in failed'
  if (props.problem.status === 0) return 'No connection'
  return props.problem.title
})
</script>

<template>
  <UAlert
    v-if="props.problem"
    :title="title"
    :description="message"
    :color="props.problem.status === 429 ? 'warning' : 'error'"
    variant="subtle"
    :icon="props.problem.status === 429 ? 'i-fas-hourglass-half' : 'i-fas-circle-exclamation'"
    role="alert"
    data-testid="form-problem"
  />
</template>
