import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import CardFilterPanel from '~/components/CardFilterPanel.vue'
import type { CardFacets } from '../../shared/api/cards'
import type { FilterFormat, ReleaseCycle } from '~/utils/card-filters'
import { emptySearchState } from '~/utils/card-search'
import { withApp } from './with-app'

const cycles: ReleaseCycle[] = [
  {
    slug: 'core-set',
    name: 'Core Set',
    releaseOrder: 1,
    official: true,
    source: null,
    packs: [{ slug: 'core-set', name: 'Core Set', releaseOrder: 1 }],
  },
  {
    slug: 'navida-prime-cycle',
    name: 'Navida Prime Cycle',
    releaseOrder: 7,
    official: false,
    source: 'Apoka',
    packs: [
      { slug: 'the-shadow-in-the-warp', name: 'The Shadow in the Warp', releaseOrder: 23 },
      { slug: 'aligned-stars', name: 'Aligned Stars', releaseOrder: 24 },
    ],
  },
]
const formats: FilterFormat[] = [
  {
    slug: 'ffg',
    name: 'FFG',
    description: 'FFG cards only.',
    pledgeCount: 0,
    rules: { allowedPacks: ['core-set'] },
  },
  {
    slug: 'apoka',
    name: 'Apoka',
    description: 'Everything.',
    pledgeCount: 28,
    rules: { allowedPacks: null },
  },
]
const facets: CardFacets = {
  traits: [
    { name: 'Ultramarines', count: 0, total: 20, mentions: 3 },
    { name: 'Soldier', count: 1, total: 24, mentions: 7 },
  ],
  keywords: [{ keyword: 'deep-strike', count: 49, total: 49 }],
}

async function mountPanel(state = emptySearchState()) {
  const updates: unknown[] = []
  const wrapper = await mountSuspended(
    withApp(CardFilterPanel, {
      state,
      cycles,
      facets,
      formats,
      onUpdate: (patch: unknown) => updates.push(patch),
    }),
  )
  return { wrapper, updates }
}

afterEach(() => {
  useUser().setUser(null)
})

describe('card filter panel', () => {
  it('disables pledges under a format without them, and says why', async () => {
    const state = emptySearchState()
    state.format = 'ffg'
    const { wrapper } = await mountPanel(state)
    // Nuxt UI puts the test id on the switch button itself.
    const pledge = wrapper.get('button[data-testid="pledge-filter"]')
    expect(pledge.attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('The Official FFG format has no pledge cards')

    const { wrapper: open } = await mountPanel()
    expect(open.get('button[data-testid="pledge-filter"]').attributes('disabled')).toBeUndefined()
  })

  it('lists unofficial cycles after official ones, tagged, and disabled outside the format', async () => {
    const state = emptySearchState()
    state.format = 'ffg'
    const { wrapper, updates } = await mountPanel(state)
    await wrapper.get('[data-testid="release-picker"]').trigger('click')
    await vi.waitFor(() =>
      expect(document.body.querySelector('[data-testid="release-options"]')).not.toBeNull(),
    )
    const options = document.body.querySelector('[data-testid="release-options"]')!
    const text = options.textContent ?? ''
    expect(text.indexOf('Core Set')).toBeLessThan(text.indexOf('Navida Prime Cycle'))
    expect(text).toContain('(Unofficial - Apoka)')
    const navida = options.querySelector('button[data-testid="release-cycle-navida-prime-cycle"]')
    expect(navida?.hasAttribute('disabled')).toBe(true)

    const core = options.querySelector<HTMLButtonElement>(
      'button[data-testid="release-cycle-core-set"]',
    )!
    core.click()
    await vi.waitFor(() => expect(updates).toContainEqual({ cycle: ['core-set'], pack: [] }))
  })

  it('explains each trait and keyword option, with catalogue counts', async () => {
    const { wrapper } = await mountPanel()
    await wrapper.get('[data-testid="keyword-filter"]').trigger('click')
    await vi.waitFor(() =>
      expect(document.body.querySelector('[data-help^="Deep Strike (X): "]')).not.toBeNull(),
    )
    const option = document.body.querySelector('[data-help^="Deep Strike (X): "]')!
    expect(option.textContent).toBe('Deep Strike')
    // Screen readers hear the explanation with the option.
    expect(option.closest('[role="option"]')?.textContent).toContain('Deep Strike value (X)')
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

    const { wrapper: traits } = await mountPanel()
    await traits.get('[data-testid="trait-filter"]').trigger('click')
    await vi.waitFor(() =>
      expect(document.body.querySelector('[data-help^="Soldier: a trait."]')).not.toBeNull(),
    )
    expect(
      document.body.querySelector('[data-help^="Soldier: a trait."]')!.getAttribute('data-help'),
    ).toContain('24 cards have it, and 7 name it in their text.')
  })

  it('offers the collection filter only to signed-in users', async () => {
    const { wrapper: signedOut } = await mountPanel()
    expect(signedOut.find('[data-testid="owned-filter"]').exists()).toBe(false)

    useUser().setUser({
      id: '01a22c00-0000-7000-8000-000000000003',
      username: 'Gaunt',
      role: 'user',
      displayName: null,
      avatar: null,
    })
    const state = emptySearchState()
    state.owned = true
    const { wrapper } = await mountPanel(state)
    const select = wrapper.get('[data-testid="owned-filter"]')
    expect(select.text()).toContain('Cards I own')
    expect(wrapper.get('a[href="/collection"]').text()).toContain('Choose the packs you own')
  })
})
