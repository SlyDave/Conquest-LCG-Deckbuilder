<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)
const heading = computed(() => (notFound.value ? 'Lost in the warp' : 'Machine spirit disturbed'))
const message = computed(() =>
  notFound.value
    ? 'The page you were looking for could not be found. It may have moved, or it may never have existed.'
    : 'Something went wrong on our side. Please try again in a moment.',
)

useSeoMeta({ title: () => `${props.error.statusCode} · ${heading.value}` })

function goHome() {
  void clearError({ redirect: '/' })
}
</script>

<template>
  <UApp>
    <NuxtLayout>
      <div class="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:py-28">
        <p class="wordmark-face text-8xl sm:text-9xl" aria-hidden="true">
          {{ props.error.statusCode }}
        </p>
        <h1 class="stencil mt-6 text-3xl sm:text-4xl">{{ heading }}</h1>
        <GiltDivider class="mt-6 w-full max-w-sm" :glyph="notFound ? 'skull' : 'cog'" />
        <p class="mt-6 text-lg text-toned">{{ message }}</p>
        <CogitatorPanel class="mt-8 w-full max-w-md text-start" tone="cyan" :flicker="false">
          <p>&gt; ERROR {{ props.error.statusCode }}</p>
          <p class="break-words opacity-80">
            &gt; {{ props.error.statusMessage || props.error.message || 'Unknown fault' }}
          </p>
        </CogitatorPanel>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <UButton icon="i-fas-house" label="Return to base" size="lg" @click="goHome" />
          <UButton
            to="/cards"
            icon="i-fas-layer-group"
            label="Browse cards"
            size="lg"
            color="neutral"
            variant="outline"
          />
        </div>
      </div>
    </NuxtLayout>
  </UApp>
</template>
