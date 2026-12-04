<script setup lang="ts">
/** Frame for the sign-in and registration pages: a riveted plate with a heading. */
const props = defineProps<{ eyebrow: string; title: string; intro?: string }>()
</script>

<template>
  <div class="mx-auto grid max-w-md px-4 py-10 sm:py-16">
    <PlatePanel as="div" :padded="false">
      <div class="px-6 pt-7 pb-2 text-center sm:px-8">
        <p class="eyebrow">{{ props.eyebrow }}</p>
        <h1 class="stencil mt-1 text-3xl">{{ props.title }}</h1>
        <p v-if="props.intro" class="mt-3 text-sm text-muted">{{ props.intro }}</p>
        <GiltDivider class="mt-5" glyph="skull" />
      </div>
      <div class="px-6 pt-4 pb-7 sm:px-8">
        <AuthSsoButtons class="mb-6" />
        <slot />
      </div>
      <div
        v-if="$slots.footer"
        class="border-t border-(--rule-soft) px-6 py-4 text-center text-sm text-muted sm:px-8"
      >
        <slot name="footer" />
      </div>
    </PlatePanel>
  </div>
</template>
