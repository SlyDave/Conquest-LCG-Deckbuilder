<script setup lang="ts">
/** A small card image linking to its page, with an optional quantity badge (squads). */
const props = defineProps<{ slug: string; name: string; quantity?: number }>()
</script>

<template>
  <NuxtLink
    :to="`/cards/${props.slug}`"
    class="group block w-28 shrink-0 rounded-(--ui-radius) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plasma-300 sm:w-32"
  >
    <div class="relative transition-transform duration-150 group-hover:-translate-y-1">
      <CardImage :slug="props.slug" :name="props.name" sizes="128px" />
      <span
        v-if="props.quantity"
        class="bevel absolute -top-2 -right-2 grid h-7 min-w-7 place-items-center rounded-full border border-black/60 bg-gilt-400 px-1.5 font-mono text-sm font-bold text-gunmetal-950"
        :aria-label="`${props.quantity} copies`"
        >×{{ props.quantity }}</span
      >
    </div>
    <p class="mt-1.5 text-xs leading-snug font-semibold text-toned group-hover:text-primary">
      {{ props.name }}
    </p>
  </NuxtLink>
</template>
