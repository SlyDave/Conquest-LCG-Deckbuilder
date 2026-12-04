<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { Password } from '#shared/api/auth'
import type { ClientProblem } from '~/utils/problem'

/** Changes the password with POST /api/v1/auth/password (the server also renews the session). */
const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: Password,
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, {
    path: ['confirm'],
    message: 'The passwords do not match',
  })
  .refine((v) => !v.currentPassword || v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password different from your current one',
  })
type Schema = z.output<typeof schema>

const state = reactive({ currentPassword: '', newPassword: '', confirm: '' })
const form = useTemplateRef('form')
const problem = ref<ClientProblem | null>(null)
const pending = ref(false)
const showPassword = ref(false)
const toast = useToast()
const length = computed(() => state.newPassword.length)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  problem.value = null
  pending.value = true
  try {
    await $fetch('/api/v1/auth/password', {
      method: 'POST',
      body: {
        currentPassword: event.data.currentPassword,
        newPassword: event.data.newPassword,
      },
    })
    Object.assign(state, { currentPassword: '', newPassword: '', confirm: '' })
    form.value?.clear()
    toast.add({ title: 'Password changed', color: 'success', icon: 'i-fas-circle-check' })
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
    data-testid="password-form"
    @submit="onSubmit"
  >
    <AuthProblemAlert :problem="problem" />
    <UFormField label="Current password" name="currentPassword" required>
      <UInput
        v-model="state.currentPassword"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="current-password"
        icon="i-fas-key"
        class="w-full"
        :ui="{ trailing: 'pe-1' }"
      >
        <template #trailing>
          <UButton
            color="neutral"
            variant="link"
            size="sm"
            :icon="showPassword ? 'i-fas-eye-slash' : 'i-fas-eye'"
            :aria-label="showPassword ? 'Hide passwords' : 'Show passwords'"
            :aria-pressed="showPassword ? 'true' : 'false'"
            @click="showPassword = !showPassword"
          />
        </template>
      </UInput>
    </UFormField>
    <UFormField label="New password" name="newPassword" required>
      <template #help>
        <span :class="length >= 10 ? 'text-success' : ''">
          At least 10 characters<span v-if="length"> ({{ length }} so far)</span>.
        </span>
      </template>
      <UInput
        v-model="state.newPassword"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="new-password"
        icon="i-fas-key"
        class="w-full"
      />
    </UFormField>
    <UFormField label="Confirm new password" name="confirm" required>
      <UInput
        v-model="state.confirm"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="new-password"
        icon="i-fas-key"
        class="w-full"
      />
    </UFormField>
    <div class="flex justify-end">
      <UButton type="submit" icon="i-fas-lock" label="Change password" :loading="pending" />
    </div>
  </UForm>
</template>
