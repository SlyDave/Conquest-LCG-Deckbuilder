<script setup lang="ts">
import type { SessionUser } from '#shared/api/auth'

const route = useRoute()
const redirect = computed(() => safeRedirect(route.query.redirect))
const { loggedIn, ensure, setUser } = useUser()

await ensure()
if (loggedIn.value) await navigateTo(redirect.value, { replace: true })

const signInLink = computed(() => ({
  path: '/sign-in',
  query: redirect.value === '/' ? {} : { redirect: redirect.value },
}))

async function onRegistered(user: SessionUser) {
  setUser(user)
  // A brand-new account lands on its settings unless it was heading somewhere.
  await navigateTo(redirect.value === '/' ? '/account?welcome=1' : redirect.value, {
    replace: true,
  })
}

useSeoMeta({
  title: 'Create an account · Conquest Deckbuilder',
  description: 'Create a free account to save and publish Warhammer 40,000: Conquest decks.',
  robots: 'noindex',
})
</script>

<template>
  <AuthShell
    eyebrow="Enlist"
    title="Create an account"
    intro="Free, and all it needs is a username and a password. No email address required."
  >
    <AuthRegisterForm @registered="onRegistered" />
    <template #footer>
      Already enlisted?
      <NuxtLink :to="signInLink" class="font-semibold text-primary hover:underline"
        >Sign in</NuxtLink
      >
    </template>
  </AuthShell>
</template>
