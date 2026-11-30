<script setup lang="ts">
import { SSO_PROVIDERS, type SsoProvider } from '~/utils/sso'

/** "Sign in with …" buttons; renders nothing until a provider is listed in utils/sso.ts. */
const props = withDefaults(defineProps<{ providers?: readonly SsoProvider[] }>(), {
  providers: () => SSO_PROVIDERS,
})
const route = useRoute()
const redirect = computed(() => safeRedirect(route.query.redirect))
function hrefFor(p: SsoProvider) {
  return redirect.value === '/'
    ? p.href
    : `${p.href}?redirect=${encodeURIComponent(redirect.value)}`
}
</script>

<template>
  <section
    v-if="props.providers.length"
    aria-label="Sign in with another account"
    data-testid="sso"
  >
    <div class="grid gap-2">
      <UButton
        v-for="p in props.providers"
        :key="p.id"
        :to="hrefFor(p)"
        external
        block
        color="neutral"
        variant="outline"
        :icon="p.icon"
        :label="`Sign in with ${p.label}`"
      />
    </div>
    <GiltDivider glyph="none" label="or" class="mt-5" />
  </section>
</template>
