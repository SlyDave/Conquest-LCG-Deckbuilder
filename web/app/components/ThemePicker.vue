<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { THEME_GROUPS, type ThemeSpec } from '~/utils/themes'

/** Colour theme menu: icon button in the header, full-width button in the mobile menu. */
const props = withDefaults(defineProps<{ block?: boolean }>(), { block: false })

const { theme, current, themes } = useTheme()

type ThemeItem = DropdownMenuItem & { swatch?: string[] }

const swatch = (t: ThemeSpec) => [t.accent.hex, t.trim.hex, t.glow.hex]

const items = computed<ThemeItem[][]>(() =>
  THEME_GROUPS.map((group) => [
    { type: 'label' as const, label: group.label },
    ...themes
      .filter((t) => t.group === group.id)
      .map((t): ThemeItem => ({
        type: 'checkbox',
        label: t.label,
        checked: theme.value === t.id,
        swatch: swatch(t),
        onSelect: () => {
          theme.value = t.id
        },
      })),
  ]),
)
</script>

<template>
  <UDropdownMenu
    :items="items"
    :content="{ align: props.block ? 'start' : 'end' }"
    :ui="{
      content: [
        'max-h-[min(32rem,var(--reka-dropdown-menu-content-available-height))]',
        props.block ? 'w-(--reka-dropdown-menu-trigger-width)' : '',
      ].join(' '),
    }"
  >
    <UButton
      v-if="props.block"
      block
      color="neutral"
      variant="outline"
      icon="i-fas-palette"
      :label="`Theme: ${current.label}`"
      trailing-icon="i-fas-chevron-down"
      :ui="{ label: 'truncate', trailingIcon: 'ms-auto' }"
      data-testid="theme-picker"
    />
    <UButton
      v-else
      color="neutral"
      variant="ghost"
      icon="i-fas-palette"
      :aria-label="`Colour theme: ${current.label}`"
      data-testid="theme-picker"
    />
    <template #item-leading="{ item }">
      <span
        v-if="(item as ThemeItem).swatch"
        class="theme-swatch"
        aria-hidden="true"
        :style="{
          '--s1': (item as ThemeItem).swatch![0],
          '--s2': (item as ThemeItem).swatch![1],
          '--s3': (item as ThemeItem).swatch![2],
        }"
      />
    </template>
  </UDropdownMenu>
</template>

<style scoped>
/* Three-band swatch: accent, trim and glow, on a riveted chip. */
.theme-swatch {
  display: inline-block;
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: var(--ui-radius);
  border: 1px solid rgb(0 0 0 / 0.55);
  background: linear-gradient(135deg, var(--s1) 0 55%, var(--s2) 55% 80%, var(--s3) 80% 100%);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.25);
}
</style>
