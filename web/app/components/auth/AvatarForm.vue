<script setup lang="ts">
import { AVATAR_MAX_BYTES, AVATAR_MEDIA_TYPES } from '#shared/api/limits'
import type { ClientProblem } from '~/utils/problem'

/** Avatar upload (POST /api/v1/me/avatar, multipart `file`) and removal. */
const props = defineProps<{ avatar: string | null; username: string }>()
const emit = defineEmits<{ changed: [avatar: string | null]; unavailable: [] }>()

const input = useTemplateRef<HTMLInputElement>('input')
const problem = ref<ClientProblem | null>(null)
const localError = ref<string | null>(null)
const pending = ref(false)
const toast = useToast()
const maxMb = AVATAR_MAX_BYTES / 1024 / 1024

function handleError(error: unknown) {
  const p = toProblem(error)
  if (p.status === 404 || p.status === 405) emit('unavailable')
  else problem.value = p
}

async function onFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (input.value) input.value.value = ''
  if (!file) return
  problem.value = null
  localError.value = null
  if (!(AVATAR_MEDIA_TYPES as readonly string[]).includes(file.type)) {
    localError.value = 'Choose a PNG, JPEG or WebP image.'
    return
  }
  if (file.size > AVATAR_MAX_BYTES) {
    localError.value = `That image is larger than ${maxMb} MB.`
    return
  }
  const body = new FormData()
  body.append('file', file)
  pending.value = true
  try {
    const res = await $fetch<{ avatar: string }>('/api/v1/me/avatar', { method: 'POST', body })
    emit('changed', res.avatar)
    toast.add({ title: 'Avatar updated', color: 'success', icon: 'i-fas-circle-check' })
  } catch (error) {
    handleError(error)
  } finally {
    pending.value = false
  }
}

async function remove() {
  problem.value = null
  pending.value = true
  try {
    await $fetch('/api/v1/me/avatar', { method: 'DELETE' })
    emit('changed', null)
  } catch (error) {
    handleError(error)
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="space-y-4" data-testid="avatar-form">
    <AuthProblemAlert :problem="problem" />
    <div class="flex flex-wrap items-center gap-5">
      <UAvatar
        :src="props.avatar ?? undefined"
        :alt="props.username"
        size="3xl"
        class="bevel ring-2 ring-(--plate-edge)"
      />
      <div class="space-y-2">
        <div class="flex flex-wrap gap-2">
          <UButton
            icon="i-fas-upload"
            label="Upload image"
            color="neutral"
            :loading="pending"
            @click="input?.click()"
          />
          <UButton
            v-if="props.avatar"
            icon="i-fas-trash"
            label="Remove"
            color="neutral"
            variant="ghost"
            :disabled="pending"
            @click="remove"
          />
        </div>
        <p class="text-sm text-muted">
          PNG, JPEG or WebP, up to {{ maxMb }} MB. We crop it to a square and resize it to 256 ×
          256.
        </p>
        <p v-if="localError" class="text-sm text-error" role="alert">{{ localError }}</p>
      </div>
    </div>
    <input
      ref="input"
      type="file"
      class="sr-only"
      tabindex="-1"
      aria-hidden="true"
      :accept="AVATAR_MEDIA_TYPES.join(',')"
      @change="onFile"
    />
  </div>
</template>
