<script setup lang="ts">
/**
 * Original CSS wordmark: heavy stencil caps with a brushed bone-silver face, hard bevel and
 * stamped shadow (see .wordmark-face in assets/css/components.css). Not an image of any logo.
 * A faction skin may replace the artwork with its own Wordmark part (same props); the
 * accessible name stays on this wrapper.
 */
const props = withDefaults(
  defineProps<{ size?: 'sm' | 'md' | 'lg' | 'xl'; subtitle?: boolean }>(),
  {
    size: 'md',
    subtitle: true,
  },
)

const faceSize = {
  sm: 'text-[1.45rem]',
  md: 'text-4xl',
  lg: 'text-6xl sm:text-7xl',
  xl: 'text-[3.4rem] sm:text-8xl lg:text-[6.5rem] xl:text-[7.5rem]',
}
const subSize = {
  sm: 'text-[0.5rem] tracking-[0.62em] mt-0.5',
  md: 'text-[0.65rem] mt-1',
  lg: 'text-xs sm:text-sm mt-2',
  xl: 'text-[0.7rem] sm:text-base mt-3',
}

const { part } = useSkin()
const skinned = part('Wordmark')
</script>

<template>
  <span
    class="inline-flex flex-col items-center select-none"
    aria-label="Conquest Deckbuilder"
    role="img"
  >
    <component
      :is="skinned"
      v-if="skinned"
      aria-hidden="true"
      :size="props.size"
      :subtitle="props.subtitle"
    />
    <template v-else>
      <span aria-hidden="true" class="wordmark-face block" :class="faceSize[props.size]"
        >Conquest</span
      >
      <span
        v-if="props.subtitle"
        aria-hidden="true"
        class="wordmark-sub flex w-full items-center justify-center gap-[0.6em] ps-[0.5em]"
        :class="subSize[props.size]"
      >
        <span class="h-px flex-1 bg-current opacity-60" />
        Deckbuilder
        <span class="h-px flex-1 bg-current opacity-60" />
      </span>
    </template>
  </span>
</template>
