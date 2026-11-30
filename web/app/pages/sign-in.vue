<script setup lang="ts">
import type { SessionUser } from '#shared/api/auth'

const route = useRoute()
const redirect = computed(() => safeRedirect(route.query.redirect))
const { loggedIn, ensure, setUser } = useUser()

await ensure()
if (loggedIn.value) await navigateTo(redirect.value, { replace: true })

const registerLink = computed(() => ({
  path: '/register',
  query: redirect.value === '/' ? {} : { redirect: redirect.value },
}))

async function onSignedIn(user: SessionUser) {
  setUser(user)
  await navigateTo(redirect.value, { replace: true })
}

useSeoMeta({
  title: 'Sign in · Conquest Deckbuilder',
  description: 'Sign in to save, publish and comment on Warhammer 40,000: Conquest decks.',
  robots: 'noindex',
})
</script>

<template>
  <AuthShell
    eyebrow="Identify yourself"
    title="Sign in"
    intro="Save decks, publish them for the community and keep track of your favourites."
  >
    <AuthSignInForm @signed-in="onSignedIn" />
    <template #footer>
      New to the sector?
      <NuxtLink :to="registerLink" class="font-semibold text-primary hover:underline"
        >Create an account</NuxtLink
      >
    </template>
  </AuthShell>
</template>
