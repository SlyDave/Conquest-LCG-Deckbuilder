<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import type { SessionUser } from '#shared/api/auth'
import type { ClientProblem } from '~/utils/problem'

/** Username + password sign-in. Emits `signed-in` with the session user. */
const emit = defineEmits<{ 'signed-in': [user: SessionUser] }>()

// Mirrors the API's LoginBody: anything that could be a credential is accepted here, so a
// wrong one reads as a failed sign-in rather than a validation error.
const schema = z.object({
  username: z.string().trim().min(1, 'Enter your username').max(64, 'That is too long'),
  password: z.string().min(1, 'Enter your password').max(256, 'That is too long'),
})
type Schema = z.output<typeof schema>

const state = reactive({ username: '', password: '' })
const form = useTemplateRef('form')
const problem = ref<ClientProblem | null>(null)
const pending = ref(false)
const showPassword = ref(false)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  problem.value = null
  pending.value = true
  try {
    const data = await $fetch<{ user: SessionUser }>('/api/v1/auth/login', {
      method: 'POST',
      body: event.data,
    })
    emit('signed-in', data.user)
  } catch (error) {
    const p = toProblem(error)
    const fields = problemFieldErrors(p)
    if (fields.length) form.value?.setErrors(fields)
    else problem.value = p
    if (p.status === 401) state.password = ''
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <UForm
    ref="form"
    :schema="schema"
    :state="state"
    class="space-y-5"
    data-testid="sign-in-form"
    @submit="onSubmit"
  >
    <AuthProblemAlert :problem="problem" />
    <UFormField label="Username" name="username" required>
      <UInput
        v-model="state.username"
        autocomplete="username"
        autocapitalize="none"
        spellcheck="false"
        icon="i-fas-user"
        size="lg"
        class="w-full"
      />
    </UFormField>
    <UFormField label="Password" name="password" required>
      <UInput
        v-model="state.password"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="current-password"
        icon="i-fas-key"
        size="lg"
        class="w-full"
        :ui="{ trailing: 'pe-1' }"
      >
        <template #trailing>
          <UButton
            color="neutral"
            variant="link"
            size="sm"
            :icon="showPassword ? 'i-fas-eye-slash' : 'i-fas-eye'"
            :aria-label="showPassword ? 'Hide password' : 'Show password'"
            :aria-pressed="showPassword ? 'true' : 'false'"
            @click="showPassword = !showPassword"
          />
        </template>
      </UInput>
    </UFormField>
    <UButton
      type="submit"
      block
      size="lg"
      icon="i-fas-right-to-bracket"
      label="Sign in"
      :loading="pending"
    />
  </UForm>
</template>
