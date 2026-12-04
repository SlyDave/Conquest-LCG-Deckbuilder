<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { NuxtLink } from '#components'
import { parseMarkdown, type MdBlock, type MdInline } from '~/utils/markdown'

/**
 * Renders user-written Markdown (deck descriptions, comments) safely: the source is parsed
 * into plain data and rendered with Vue elements, never `v-html`, so raw HTML stays text.
 */
const props = defineProps<{ text: string }>()
const blocks = computed(() => parseMarkdown(props.text))

const LINK = 'text-primary underline underline-offset-2 hover:text-primary/80'

function inline(nodes: MdInline[]): VNodeChild[] {
  return nodes.map((node) => {
    switch (node.kind) {
      case 'text':
        return node.text
      case 'strong':
        return h('strong', { class: 'text-highlighted' }, inline(node.children))
      case 'em':
        return h('em', inline(node.children))
      case 'code':
        return h('code', { class: 'md-code' }, node.text)
      case 'br':
        return h('br')
      case 'link':
        return node.internal
          ? h(NuxtLink, { to: node.href, class: LINK }, () => inline(node.children))
          : h(
              'a',
              {
                href: node.href,
                class: LINK,
                rel: 'nofollow noopener noreferrer',
                target: '_blank',
              },
              inline(node.children),
            )
    }
  })
}

function block(b: MdBlock): VNodeChild {
  switch (b.kind) {
    case 'p':
      return h('p', inline(b.children))
    case 'h':
      return h(
        `h${b.level + 2}`,
        { class: 'font-display tracking-wide text-highlighted uppercase' },
        inline(b.children),
      )
    case 'ul':
      return h(
        'ul',
        { class: 'list-disc ps-5 space-y-1' },
        b.items.map((item) => h('li', inline(item))),
      )
    case 'ol':
      return h(
        'ol',
        { class: 'list-decimal ps-5 space-y-1' },
        b.items.map((item) => h('li', inline(item))),
      )
    case 'quote':
      return h(
        'blockquote',
        { class: 'border-s-2 border-gilt-500/60 ps-3 text-muted space-y-2' },
        b.blocks.map(block),
      )
    case 'code':
      return h('pre', { class: 'md-pre' }, [h('code', b.text)])
    case 'hr':
      return h('hr', { class: 'border-(--rule-soft)' })
  }
}

const Rendered = () => blocks.value.map(block)
</script>

<template>
  <div class="safe-markdown space-y-3 break-words" data-testid="safe-markdown">
    <Rendered />
  </div>
</template>

<style scoped>
.safe-markdown :deep(.md-code) {
  font-family: var(--font-mono, monospace);
  font-size: 0.85em;
  padding: 0.1em 0.3em;
  border-radius: 3px;
  background: var(--ui-bg-elevated);
}
.safe-markdown :deep(.md-pre) {
  font-family: var(--font-mono, monospace);
  font-size: 0.85em;
  padding: 0.75rem;
  border-radius: var(--ui-radius);
  background: var(--ui-bg-muted);
  overflow-x: auto;
  white-space: pre;
}
</style>
