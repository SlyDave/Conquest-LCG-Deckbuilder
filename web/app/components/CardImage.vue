<script setup lang="ts">
import {
  CARD_ASPECT,
  CARD_IMAGE_WIDTHS,
  cardImageSrcset,
  cardImageUrl,
  hasCardImage,
  type CardImageSize,
  type CardImageVariant,
  type ImageKind,
} from '~/utils/card-images'

/**
 * A card image at the correct 5:7 aspect ratio, lazy-loaded, with a responsive srcset.
 * `variant` switches to the bloodied side or the Apoka errata version when one exists;
 * otherwise the front is shown. Missing images fall back to a titled placeholder plate.
 */
const props = withDefaults(
  defineProps<{
    slug: string
    /** Card name, used for alt text. */
    name: string
    size?: CardImageSize
    variant?: CardImageVariant
    kind?: ImageKind
    /** `sizes` attribute; defaults to the chosen size's pixel width. */
    sizes?: string
    eager?: boolean
  }>(),
  { size: 'thumb', variant: 'front', kind: 'cards', sizes: undefined, eager: false },
)

const VARIANT_ALT: Record<CardImageVariant, string> = {
  front: '',
  bloodied: ' (bloodied)',
  'errata-apoka': ' (Apoka errata)',
}

const shownVariant = computed<CardImageVariant>(() =>
  props.variant !== 'front' &&
  hasCardImage(props.slug, { variant: props.variant, kind: props.kind })
    ? props.variant
    : 'front',
)
const src = computed(() =>
  cardImageUrl(props.slug, { size: props.size, variant: shownVariant.value, kind: props.kind }),
)
const srcset = computed(() =>
  cardImageSrcset(props.slug, { variant: shownVariant.value, kind: props.kind }),
)
const width = computed(() => CARD_IMAGE_WIDTHS[props.size])
const height = computed(() => Math.round((width.value * CARD_ASPECT.height) / CARD_ASPECT.width))
const alt = computed(() => `${props.name}${VARIANT_ALT[shownVariant.value]}`)
</script>

<template>
  <div
    class="card-image relative overflow-hidden rounded-[4.5%/3.2%] bg-gunmetal-900 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.8)]"
    :style="{ aspectRatio: `${CARD_ASPECT.width} / ${CARD_ASPECT.height}` }"
    :data-variant="shownVariant"
  >
    <img
      v-if="src"
      :src="src"
      :srcset="srcset ?? undefined"
      :sizes="props.sizes ?? `${width}px`"
      :width="width"
      :height="height"
      :alt="alt"
      :loading="props.eager ? 'eager' : 'lazy'"
      decoding="async"
      class="size-full object-cover"
    />
    <div
      v-else
      role="img"
      :aria-label="`${alt} (image unavailable)`"
      class="metal-texture flex size-full flex-col items-center justify-center gap-2 border border-(--plate-edge) p-3 text-center"
    >
      <UIcon name="i-fad-cards-blank" class="size-8 text-gilt-500" />
      <span class="font-display text-xs uppercase tracking-wider text-muted">{{ props.name }}</span>
    </div>
  </div>
</template>
