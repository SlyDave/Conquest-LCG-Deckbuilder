<script setup lang="ts">
/** Riveted gunmetal plate: the basic surface for grouped content. */
const props = withDefaults(
  defineProps<{
    as?: string
    title?: string
    eyebrow?: string
    rivets?: boolean
    padded?: boolean
  }>(),
  { as: 'section', title: undefined, eyebrow: undefined, rivets: true, padded: true },
)
const slots = defineSlots<{
  default?: () => unknown
  header?: () => unknown
  footer?: () => unknown
  actions?: () => unknown
}>()
const headingId = useId()
// Faction skins restyle .plate/.rivets/.metal-texture in CSS and may add a PlateDecor part
// (welds, glyph stamps) laid over the plate behind the content.
const { part } = useSkin()
const decor = part('PlateDecor')
</script>

<template>
  <component
    :is="props.as"
    class="plate metal-texture"
    :class="{ rivets: props.rivets }"
    :aria-labelledby="props.title ? headingId : undefined"
  >
    <component :is="decor" v-if="decor" />
    <header
      v-if="props.title || slots.header || slots.actions"
      class="flex items-center justify-between gap-3 border-b border-(--rule-soft) px-5 py-3"
    >
      <slot name="header">
        <div class="min-w-0">
          <p v-if="props.eyebrow" class="eyebrow">{{ props.eyebrow }}</p>
          <h2 :id="headingId" class="stencil text-lg leading-tight sm:text-xl">
            {{ props.title }}
          </h2>
        </div>
      </slot>
      <div v-if="slots.actions" class="shrink-0"><slot name="actions" /></div>
    </header>
    <div :class="props.padded ? 'p-5' : ''"><slot /></div>
    <footer v-if="slots.footer" class="border-t border-(--rule-soft) px-5 py-3">
      <slot name="footer" />
    </footer>
  </component>
</template>
