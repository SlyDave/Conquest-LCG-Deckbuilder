<script setup lang="ts">
/** "Import a deck" button and dialog (the form lives in ImportForm). */
const props = withDefaults(
  defineProps<{ label?: string; variant?: 'outline' | 'ghost' | 'solid' }>(),
  { label: 'Import a deck', variant: 'outline' },
)
const open = ref(false)
</script>

<template>
  <UModal
    v-model:open="open"
    title="Import a deck"
    description="Paste a list from another site or a deck file. Nothing is saved until you save it in the builder."
    :ui="{ content: 'sm:max-w-2xl' }"
  >
    <UButton
      color="neutral"
      :variant="props.variant"
      icon="i-fas-upload"
      :label="props.label"
      data-testid="open-import"
    />
    <template #body>
      <BuilderImportForm @opened="open = false" />
    </template>
  </UModal>
</template>
