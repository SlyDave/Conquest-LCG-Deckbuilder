<script setup lang="ts">
import { parseMarkdownLite } from '~/utils/markdown-lite'

/** Renders FAQ answers and clarifications (a safe Markdown subset; no raw HTML). */
const props = defineProps<{ text: string }>()
const paragraphs = computed(() => parseMarkdownLite(props.text))
</script>

<template>
  <div class="space-y-2">
    <p v-for="(nodes, i) in paragraphs" :key="i">
      <template v-for="(node, j) in nodes" :key="j">
        <strong v-if="node.kind === 'strong'" class="text-highlighted">{{ node.text }}</strong>
        <em v-else-if="node.kind === 'em'">{{ node.text }}</em>
        <a
          v-else-if="node.kind === 'link'"
          :href="node.href"
          class="text-primary underline underline-offset-2"
          rel="noopener"
          >{{ node.text }}</a
        >
        <template v-else>{{ node.text }}</template>
      </template>
    </p>
  </div>
</template>
