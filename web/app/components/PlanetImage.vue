<script setup lang="ts">
import {
  CARD_IMAGE_WIDTHS,
  cardImageSrcset,
  cardImageUrl,
  type CardImageSize,
} from '~/utils/card-images'

/**
 * A planet card. The scans are stored portrait (rotated a quarter-turn clockwise), so the
 * image is turned back and shown in a 7:5 landscape frame.
 */
const props = withDefaults(
  defineProps<{
    slug: string
    name: string
    size?: CardImageSize
    sizes?: string
    eager?: boolean
  }>(),
  { size: 'thumb', sizes: undefined, eager: false },
)
const src = computed(() => cardImageUrl(props.slug, { size: props.size, kind: 'planets' }))
const srcset = computed(() => cardImageSrcset(props.slug, { kind: 'planets' }))
const width = computed(() => CARD_IMAGE_WIDTHS[props.size])
</script>

<template>
  <div
    class="planet-image relative aspect-[7/5] overflow-hidden rounded-[3.2%/4.5%] bg-gunmetal-900 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.8)]"
  >
    <img
      v-if="src"
      :src="src"
      :srcset="srcset ?? undefined"
      :sizes="props.sizes ?? `${width}px`"
      :width="width"
      :height="Math.round((width * 7) / 5)"
      :alt="props.name"
      :loading="props.eager ? 'eager' : 'lazy'"
      decoding="async"
      class="planet-image__img"
    />
    <div
      v-else
      role="img"
      :aria-label="`${props.name} (image unavailable)`"
      class="metal-texture flex size-full flex-col items-center justify-center gap-2 border border-(--plate-edge) p-3 text-center"
    >
      <UIcon name="i-fas-earth-europe" class="size-8 text-gilt-500" />
      <span class="font-display text-xs tracking-wider uppercase text-muted">{{ props.name }}</span>
    </div>
  </div>
</template>

<style scoped>
/* The portrait image is 5/7 of the frame's width; turned a quarter, it fills the frame. */
.planet-image__img {
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(100% * 5 / 7);
  height: auto;
  aspect-ratio: 5 / 7;
  max-width: none;
  object-fit: cover;
  transform: translate(-50%, -50%) rotate(-90deg);
}
</style>
