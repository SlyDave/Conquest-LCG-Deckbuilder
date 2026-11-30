<script setup lang="ts">
/**
 * A card name that shows the card image on hover (mouse), focus or tap (touch). The trigger
 * is a button so keyboard users can open the preview too; the link to the card page is in
 * the preview.
 */
const props = withDefaults(
  defineProps<{
    slug: string
    name: string
    bloodied?: boolean
    side?: 'left' | 'right' | 'top' | 'bottom'
  }>(),
  { bloodied: false, side: 'right' },
)
const open = ref(false)
</script>

<template>
  <UPopover
    v-model:open="open"
    mode="hover"
    :open-delay="120"
    :close-delay="80"
    :content="{ side: props.side, sideOffset: 10, collisionPadding: 12 }"
    :ui="{ content: 'p-2 w-64' }"
  >
    <button
      type="button"
      class="min-w-0 truncate text-start hover:text-primary focus-visible:text-primary focus-visible:outline-none"
      :aria-label="`Preview ${props.name}`"
      :aria-expanded="open ? 'true' : 'false'"
      @click="open = !open"
    >
      <slot>{{ props.name }}</slot>
    </button>
    <template #content>
      <div class="space-y-2">
        <CardImage :slug="props.slug" :name="props.name" size="full" sizes="240px" eager />
        <CardImage
          v-if="props.bloodied"
          :slug="props.slug"
          :name="props.name"
          variant="bloodied"
          size="full"
          sizes="240px"
        />
        <NuxtLink
          :to="`/cards/${props.slug}`"
          class="flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wider text-primary uppercase hover:underline"
        >
          Card page <UIcon name="i-fas-arrow-right" class="size-3" aria-hidden="true" />
        </NuxtLink>
      </div>
    </template>
  </UPopover>
</template>
