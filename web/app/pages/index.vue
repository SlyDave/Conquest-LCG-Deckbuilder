<script setup lang="ts">
const { data } = await useFetch('/api/health')
</script>

<template>
  <UContainer class="py-16">
    <h1 class="text-4xl font-bold">Conquest Deckbuilder</h1>
    <p class="mt-4">Server status: {{ data?.status ?? 'unknown' }}</p>
  </UContainer>
</template>
