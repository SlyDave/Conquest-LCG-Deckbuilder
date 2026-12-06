<script setup lang="ts">
import { MAIN_NAV } from '~/utils/navigation'

/** `focusin` (unlike the default `focus`) bubbles from the input, so keyboard users hydrate it too. */
const SEARCH_HYDRATE_ON: (keyof HTMLElementEventMap)[] = ['pointerenter', 'focusin', 'click']

const route = useRoute()
const { user, loggedIn, signOut } = useUser()
// Come back here after signing in (but not to the sign-in pages themselves).
const signInTo = computed(() => {
  const back = safeRedirect(route.fullPath)
  return { path: '/sign-in', query: back === '/' ? {} : { redirect: back } }
})
const mobileOpen = ref(false)
const menuId = useId()

// Close the mobile menu on navigation and on Escape.
watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  },
)
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && mobileOpen.value) mobileOpen.value = false
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

const primary = MAIN_NAV.filter((item) => !item.children)
const more = MAIN_NAV.find((item) => item.children)
const moreItems = computed(() =>
  (more?.children ?? []).map((child) => ({ label: child.label, icon: child.icon, to: child.to })),
)
const displayName = computed(() => user.value?.displayName || user.value?.username || '')
const userItems = computed(() => {
  const username = user.value?.username ?? ''
  return [
    [{ label: displayName.value, avatar: avatarProps.value, type: 'label' as const }],
    [
      { label: 'Profile', icon: 'i-fas-user', to: `/users/${encodeURIComponent(username)}` },
      { label: 'My decks', icon: 'i-fas-book', to: '/me/decks' },
      { label: 'Liked decks', icon: 'i-fas-heart', to: '/me/liked' },
      { label: 'My collection', icon: 'i-fas-box-open', to: '/collection' },
      { label: 'Account', icon: 'i-fas-gear', to: '/account' },
    ],
    [{ label: 'Sign out', icon: 'i-fas-right-from-bracket', onSelect: () => void signOut() }],
  ]
})
const avatarProps = computed(() => ({
  src: user.value?.avatar ?? undefined,
  alt: user.value?.username ?? '',
}))

function isActive(to: string) {
  return route.path === to || route.path.startsWith(`${to}/`)
}
</script>

<template>
  <header class="metal-texture gilt-edge-b sticky top-0 z-40">
    <div
      class="mx-auto flex h-(--ui-header-height) max-w-(--ui-container) items-center gap-4 px-4 sm:px-6 lg:px-8"
    >
      <NuxtLink
        to="/"
        class="shrink-0 rounded-(--ui-radius) focus-visible:outline-2 focus-visible:outline-offset-4"
        aria-label="Conquest Deckbuilder: home"
      >
        <AppWordmark size="sm" />
      </NuxtLink>

      <nav aria-label="Main" class="hidden min-w-0 flex-1 lg:block">
        <ul class="flex items-center gap-0.5">
          <li v-for="item in primary" :key="item.to">
            <NuxtLink
              :to="item.to"
              class="nav-link"
              :class="{ 'nav-link--active': isActive(item.to) }"
              :aria-current="isActive(item.to) ? 'page' : undefined"
            >
              {{ item.label }}
            </NuxtLink>
          </li>
          <li v-if="more">
            <UDropdownMenu :items="moreItems" :content="{ align: 'start' }">
              <button type="button" class="nav-link inline-flex items-center gap-1">
                More<span class="sr-only"> pages</span>
                <UIcon name="i-fas-chevron-down" class="size-3" />
              </button>
            </UDropdownMenu>
          </li>
        </ul>
      </nav>

      <div class="ms-auto flex items-center gap-2">
        <!-- The search menu's code (input menu, virtualiser) loads on first hover, click or focus. -->
        <LazyHeaderCardSearch
          class="hidden w-56 xl:block"
          :hydrate-on-interaction="SEARCH_HYDRATE_ON"
        />
        <UButton
          to="/cards"
          icon="i-fas-magnifying-glass"
          color="neutral"
          variant="ghost"
          aria-label="Search cards"
          class="hidden lg:inline-flex xl:hidden"
        />
        <span class="hidden sm:inline-flex"><ThemePicker /></span>
        <ClientOnly>
          <UColorModeButton color="neutral" variant="ghost" />
          <template #fallback><span class="inline-block size-8" /></template>
        </ClientOnly>
        <template v-if="loggedIn">
          <UDropdownMenu :items="userItems" :content="{ align: 'end' }">
            <UButton
              color="neutral"
              variant="outline"
              size="sm"
              :label="displayName"
              :avatar="avatarProps"
              :aria-label="`Account menu for ${displayName}`"
              class="hidden max-w-48 sm:inline-flex"
              :ui="{ label: 'truncate normal-case tracking-normal' }"
              data-testid="user-menu"
            />
          </UDropdownMenu>
        </template>
        <UButton
          v-else
          icon="i-fas-right-to-bracket"
          label="Sign in"
          color="neutral"
          variant="outline"
          size="sm"
          class="hidden sm:inline-flex"
          :to="signInTo"
        />
        <UButton
          :icon="mobileOpen ? 'i-fas-xmark' : 'i-fas-bars'"
          color="neutral"
          variant="outline"
          class="lg:hidden"
          :aria-expanded="mobileOpen ? 'true' : 'false'"
          :aria-controls="menuId"
          :aria-label="mobileOpen ? 'Close menu' : 'Open menu'"
          data-testid="mobile-menu-toggle"
          @click="mobileOpen = !mobileOpen"
        />
      </div>
    </div>

    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-show="mobileOpen"
        :id="menuId"
        data-testid="mobile-menu"
        class="metal-texture gilt-edge-b absolute inset-x-0 top-full max-h-[calc(100dvh-var(--ui-header-height))] overflow-y-auto lg:hidden"
      >
        <div class="mx-auto max-w-(--ui-container) space-y-4 px-4 py-4 sm:px-6">
          <LazyHeaderCardSearch size="lg" :hydrate-on-interaction="SEARCH_HYDRATE_ON" />
          <div class="sm:hidden"><ThemePicker block /></div>
          <nav aria-label="Main (mobile)">
            <ul class="divide-y divide-(--rule-soft) border-y border-(--rule-soft)">
              <template v-for="item in MAIN_NAV" :key="item.to">
                <template v-if="item.children">
                  <li v-for="child in item.children" :key="child.to">
                    <NuxtLink
                      :to="child.to"
                      class="mobile-link"
                      :aria-current="isActive(child.to) ? 'page' : undefined"
                    >
                      <UIcon :name="child.icon" class="size-4 text-gilt-500" />{{ child.label }}
                    </NuxtLink>
                  </li>
                </template>
                <li v-else>
                  <NuxtLink
                    :to="item.to"
                    class="mobile-link"
                    :aria-current="isActive(item.to) ? 'page' : undefined"
                  >
                    <UIcon :name="item.icon" class="size-4 text-gilt-500" />{{ item.label }}
                  </NuxtLink>
                </li>
              </template>
            </ul>
          </nav>
          <div v-if="loggedIn" class="space-y-2">
            <p class="flex items-center gap-2 text-sm text-muted">
              <UAvatar v-bind="avatarProps" size="xs" />
              Signed in as
              <span class="font-semibold text-highlighted">{{ displayName }}</span>
            </p>
            <div class="grid grid-cols-2 gap-2">
              <UButton
                block
                icon="i-fas-book"
                label="My decks"
                to="/me/decks"
                color="neutral"
                variant="outline"
              />
              <UButton
                block
                icon="i-fas-box-open"
                label="My collection"
                to="/collection"
                color="neutral"
                variant="outline"
              />
              <UButton
                block
                icon="i-fas-gear"
                label="Account"
                to="/account"
                color="neutral"
                variant="outline"
              />
            </div>
            <UButton
              block
              icon="i-fas-right-from-bracket"
              label="Sign out"
              color="neutral"
              variant="ghost"
              @click="signOut"
            />
          </div>
          <UButton
            v-else
            block
            icon="i-fas-right-to-bracket"
            label="Sign in"
            color="primary"
            :to="signInTo"
          />
        </div>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.nav-link {
  display: block;
  padding: 0.5rem 0.7rem;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--ui-text-toned);
  border-radius: var(--ui-radius);
  position: relative;
  transition: color 0.15s;
}
.nav-link:hover {
  color: var(--ui-text-highlighted);
}
.nav-link--active {
  color: var(--ui-text-highlighted);
}
.nav-link--active::after {
  content: '';
  position: absolute;
  inset-inline: 0.7rem;
  bottom: 0.15rem;
  height: 2px;
  background: var(--color-plasma-300);
  box-shadow: 0 0 8px var(--glow);
}
html:not(.dark) .nav-link--active::after {
  background: var(--color-ultramarine-700);
  box-shadow: none;
}
.mobile-link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.85rem 0.25rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-size: 0.85rem;
  color: var(--ui-text-highlighted);
}
.mobile-link[aria-current='page'] {
  color: var(--ui-primary);
}
</style>
