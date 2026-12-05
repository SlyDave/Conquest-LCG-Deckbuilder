/**
 * The signed-in user's collection (GET/PUT /api/v1/me/collection), shared by every page that
 * shows it. It loads once per user and follows sign-in and sign-out.
 */
import type { Collection } from '#shared/api/collection'
import { ownedFromApi, ownedToApi, type OwnedPacks } from '~/utils/collection'

interface CollectionState {
  userId: string | null
  owned: OwnedPacks | null
}

export function useCollection() {
  const { user, loggedIn } = useUser()
  const state = useState<CollectionState>('collection', () => ({ userId: null, owned: null }))
  const pending = useState<boolean>('collection-pending', () => false)
  const fetcher = import.meta.server ? useRequestFetch() : $fetch

  /** The owned packs, or null when signed out or not loaded yet. */
  const owned = computed<OwnedPacks | null>(() =>
    user.value && state.value.userId === user.value.id ? state.value.owned : null,
  )

  async function load(force = false): Promise<OwnedPacks | null> {
    const id = user.value?.id ?? null
    if (!id) return null
    if (!force && state.value.userId === id && state.value.owned) return state.value.owned
    pending.value = true
    try {
      const data = await fetcher<Collection>('/api/v1/me/collection')
      state.value = { userId: id, owned: ownedFromApi(data.packs) }
    } finally {
      pending.value = false
    }
    return state.value.owned
  }

  /** Saves the whole collection; `order` is every pack slug in release order. */
  async function save(next: OwnedPacks, order: readonly string[] = []): Promise<OwnedPacks> {
    const id = user.value?.id
    if (!id) throw new Error('Sign in to save your collection.')
    const data = await $fetch<Collection>('/api/v1/me/collection', {
      method: 'PUT',
      body: { packs: ownedToApi(next, order) },
    })
    state.value = { userId: id, owned: ownedFromApi(data.packs) }
    return state.value.owned!
  }

  return { owned, loggedIn, pending, load, save }
}
