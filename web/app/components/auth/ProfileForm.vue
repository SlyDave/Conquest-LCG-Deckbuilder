<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { BIO_MAX, DISPLAY_NAME_MAX } from '#shared/api/limits'
import type { PublicProfile } from '#shared/api/users'
import type { ClientProblem } from '~/utils/problem'

/** Display name and bio, saved with PATCH /api/v1/me. */
const props = defineProps<{ profile: PublicProfile | null }>()
const emit = defineEmits<{ saved: [profile: PublicProfile]; unavailable: [] }>()

const schema = z.object({
  displayName: z
    .string()
    .trim()
    .max(DISPLAY_NAME_MAX, `Display names are at most ${DISPLAY_NAME_MAX} characters`),
  bio: z.string().trim().max(BIO_MAX, `Bios are at most ${BIO_MAX} characters`),
})
type Schema = z.output<typeof schema>

const state = reactive({ displayName: '', bio: '' })
watch(
  () => props.profile,
  (p) => {
    state.displayName = p?.displayName ?? ''
    state.bio = p?.bio ?? ''
  },
  { immediate: true },
)

const form = useTemplateRef('form')
const problem = ref<ClientProblem | null>(null)
const pending = ref(false)
const toast = useToast()

async function onSubmit(event: FormSubmitEvent<Schema>) {
  problem.value = null
  pending.value = true
  try {
    const profile = await $fetch<PublicProfile>('/api/v1/me', {
      method: 'PATCH',
      body: event.data,
    })
    emit('saved', profile)
    toast.add({ title: 'Profile saved', color: 'success', icon: 'i-fas-circle-check' })
  } catch (error) {
    const p = toProblem(error)
    if (p.status === 404 || p.status === 405) {
      emit('unavailable')
      return
    }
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
    data-testid="profile-form"
    @submit="onSubmit"
  >
    <AuthProblemAlert :problem="problem" />
    <UFormField
      label="Display name"
      name="displayName"
      :help="`Optional, shown instead of your username on your profile (up to ${DISPLAY_NAME_MAX} characters).`"
    >
      <UInput v-model="state.displayName" class="w-full" :maxlength="DISPLAY_NAME_MAX" />
    </UFormField>
    <UFormField label="Bio" name="bio">
      <template #help>
        A few words about you and your armies.
        <span class="font-mono" :class="state.bio.length > BIO_MAX ? 'text-error' : ''"
          >{{ state.bio.length }}/{{ BIO_MAX }}</span
        >
      </template>
      <UTextarea v-model="state.bio" :rows="4" autoresize class="w-full" />
    </UFormField>
    <div class="flex justify-end">
      <UButton type="submit" icon="i-fas-floppy-disk" label="Save profile" :loading="pending" />
    </div>
  </UForm>
</template>
