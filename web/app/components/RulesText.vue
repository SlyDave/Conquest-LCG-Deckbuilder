<script setup lang="ts">
import { parseRulesText } from '~/utils/rules-text'

/**
 * Printed card text: one paragraph per line, bold trigger labels ("Reaction:"), game
 * symbols for RESOURCE and friends, ATK/HP as stat abbreviations, and bold keywords that
 * explain themselves in a tooltip (hover or keyboard focus).
 */
const props = defineProps<{ text: string | null | undefined }>()
const lines = computed(() => parseRulesText(props.text, { keywords: true }))
</script>

<template>
  <div class="rules-text space-y-2 leading-relaxed">
    <p v-for="(line, i) in lines" :key="i">
      <template v-for="(seg, j) in line" :key="j">
        <strong v-if="seg.kind === 'trigger'" class="rules-trigger">{{ seg.text }}</strong>
        <GameSymbol
          v-else-if="seg.kind === 'symbol'"
          :name="seg.symbol"
          :label="seg.text"
          class="rules-symbol"
          :data-symbol="seg.symbol"
        />
        <KeywordTip v-else-if="seg.kind === 'keyword'" :keyword="seg.keyword" :value="seg.value"
          ><strong class="rules-keyword">{{ seg.text }}</strong></KeywordTip
        >
        <abbr v-else-if="seg.kind === 'stat'" :title="seg.label" class="rules-stat">{{
          seg.text
        }}</abbr>
        <template v-else>{{ seg.text }}</template>
      </template>
    </p>
  </div>
</template>

<style scoped>
.rules-trigger {
  font-weight: 700;
  color: var(--ui-text-highlighted);
}
.rules-keyword {
  font-weight: 700;
  color: var(--ui-text-highlighted);
}
.rules-symbol {
  display: inline-block;
  width: 1.1em;
  height: 1.1em;
  vertical-align: -0.2em;
  margin-inline: 0.05em;
  color: var(--color-gilt-400);
}
html:not(.dark) .rules-symbol {
  color: var(--color-gilt-700);
}
.rules-stat {
  font-family: var(--font-mono);
  font-size: 0.85em;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-decoration: none;
  color: var(--ui-text-highlighted);
}
</style>
