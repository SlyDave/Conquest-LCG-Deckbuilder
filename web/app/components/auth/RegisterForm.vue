<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { Password, Username, type SessionUser } from '#shared/api/auth'
import type { ClientProblem } from '~/utils/problem'

/** Account creation with the API's own username and password rules. */
const emit = defineEmits<{ registered: [user: SessionUser] }>()

const schema = z
  .object({ username: Username, password: Password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    message: 'The passwords do not match',
  })
type Schema = z.output<typeof schema>

const state = reactive({ username: '', password: '', confirm: '' })
const form = useTemplateRef('form')
const problem = ref<ClientProblem | null>(null)
const pending = ref(false)
const showPassword = ref(false)

const length = computed(() => state.password.length)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  problem.value = null
  pending.value = true
  try {
    const data = await $fetch<{ user: SessionUser }>('/api/v1/auth/register', {
      method: 'POST',
      body: { username: event.data.username, password: event.data.password },
    })
    emit('registered', data.user)
  } catch (error) {
    const p = toProblem(error)
    const fields = problemFieldErrors(p)
    if (fields.length) form.value?.setErrors(fields)
    else problem.value = p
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
    data-testid="register-form"
    @submit="onSubmit"
  >
    <AuthProblemAlert :problem="problem" />
    <UFormField
      label="Username"
      name="username"
      required
      help="3–24 characters: letters, digits, underscores and hyphens. Shown on your decks."
    >
      <UInput
        v-model="state.username"
        autocomplete="username"
        autocapitalize="none"
        spellcheck="false"
        icon="i-fas-user"
        size="lg"
        class="w-full"
        maxlength="24"
      />
    </UFormField>
    <UFormField label="Password" name="password" required>
      <template #help>
        <span :class="length >= 10 ? 'text-success' : ''">
          At least 10 characters<span v-if="length"> ({{ length }} so far)</span>. A passphrase of a
          few unrelated words works well.
        </span>
      </template>
      <UInput
        v-model="state.password"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="new-password"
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
    <UFormField label="Confirm password" name="confirm" required>
      <UInput
        v-model="state.confirm"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="new-password"
        icon="i-fas-key"
        size="lg"
        class="w-full"
      />
    </UFormField>
    <UButton
      type="submit"
      block
      size="lg"
      icon="i-fas-user-plus"
      label="Create account"
      :loading="pending"
    />
  </UForm>
</template>
