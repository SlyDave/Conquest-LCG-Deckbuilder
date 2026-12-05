<script setup lang="ts">
import type { PublicProfile } from '#shared/api/users'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const { user, setProfile, signOut } = useUser()
const username = computed(() => user.value?.username ?? '')

const { data: profile, error } = await useFetch<PublicProfile>(
  () => `/api/v1/users/${encodeURIComponent(username.value)}`,
  { key: `account-profile-${username.value}` },
)
// Profile editing is new: until the API answers, show the forms' placeholders.
const unavailable = ref(false)
const welcome = computed(() => route.query.welcome === '1')

function onSaved(next: PublicProfile) {
  profile.value = next
  setProfile({ displayName: next.displayName, avatar: next.avatar })
}
function onAvatar(avatar: string | null) {
  if (profile.value) profile.value = { ...profile.value, avatar }
  setProfile({ avatar })
}

const memberSince = computed(() =>
  profile.value
    ? new Date(profile.value.createdAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null,
)

useSeoMeta({ title: 'Account · Conquest Deckbuilder', robots: 'noindex' })
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 pt-8 pb-16 sm:px-6">
    <header class="mb-8">
      <p class="eyebrow">Your dossier</p>
      <h1 class="stencil text-3xl sm:text-4xl">Account</h1>
    </header>

    <UAlert
      v-if="welcome"
      class="mb-6"
      color="success"
      variant="subtle"
      icon="i-fas-circle-check"
      title="Welcome aboard"
      :description="`Your account ${username} is ready. Add a display name and avatar if you like, or go straight to building a deck.`"
    />
    <UAlert
      v-if="unavailable || (error && error.statusCode !== 404)"
      class="mb-6"
      color="warning"
      variant="subtle"
      icon="i-fas-triangle-exclamation"
      title="Profile settings are not available yet"
      description="Editing your profile is being switched on. Your account itself works as normal; please try again later."
      data-testid="profile-unavailable"
    />

    <div class="space-y-6">
      <PlatePanel title="Avatar" eyebrow="Portrait">
        <AuthAvatarForm
          :avatar="profile?.avatar ?? null"
          :username="username"
          @changed="onAvatar"
          @unavailable="unavailable = true"
        />
      </PlatePanel>

      <PlatePanel title="Profile" eyebrow="Public details">
        <AuthProfileForm
          :profile="profile ?? null"
          @saved="onSaved"
          @unavailable="unavailable = true"
        />
      </PlatePanel>

      <PlatePanel title="Collection" eyebrow="Munitorum ledger">
        <p class="text-sm text-muted">
          Mark the Core Sets, deluxe expansions and war packs you own, then filter the card list and
          deck builder to the cards you have.
        </p>
        <UButton
          class="mt-4"
          to="/collection"
          icon="i-fas-box-open"
          label="Manage my collection"
          color="neutral"
          variant="outline"
        />
      </PlatePanel>

      <PlatePanel title="Sign-in" eyebrow="Credentials">
        <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt class="text-muted">Username</dt>
          <dd class="font-mono text-highlighted">{{ username }}</dd>
          <template v-if="memberSince">
            <dt class="text-muted">Member since</dt>
            <dd>{{ memberSince }}</dd>
          </template>
        </dl>
        <USeparator class="my-5" />
        <h3 class="mb-3 font-semibold text-highlighted">Change password</h3>
        <AuthPasswordForm />
        <template #footer>
          <div class="flex flex-wrap justify-between gap-3">
            <UButton
              :to="`/users/${username}`"
              icon="i-fas-user"
              label="View public profile"
              color="neutral"
              variant="outline"
            />
            <UButton
              icon="i-fas-right-from-bracket"
              label="Sign out"
              color="neutral"
              variant="ghost"
              @click="signOut"
            />
          </div>
        </template>
      </PlatePanel>
    </div>
  </div>
</template>
