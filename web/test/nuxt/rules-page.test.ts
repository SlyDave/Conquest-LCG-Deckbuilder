import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import RulesPage from '~/pages/rules.vue'
import FormatsIndex from '~/pages/formats/index.vue'

const rules = (allowedPacks: string[] | null, banMode: string, errata: string) => ({
  allowedPacks,
  banMode,
  errata,
  minimumDeckSize: 50,
  maxCopies: 3,
  deckNameMax: 27,
  pledgeCountsTowardsMinimum: false,
})
registerEndpoint('/api/v1/formats', () => ({
  items: [
    {
      slug: 'ffg',
      name: 'FFG',
      description: null,
      bannedCount: 0,
      isDefault: false,
      rules: rules(['core-set'], 'ignore', 'none'),
    },
    {
      slug: 'apoka',
      name: 'Apoka',
      description: null,
      bannedCount: 15,
      isDefault: true,
      rules: rules(null, 'warn', 'latest'),
    },
    {
      slug: 'anything-goes',
      name: 'Anything Goes',
      description: null,
      bannedCount: 0,
      isDefault: false,
      rules: rules(null, 'ignore', 'optional'),
    },
  ],
}))

const ACTIVE_PANEL = '[role="tabpanel"][data-state="active"]'

describe('rules page', () => {
  it('shows one tab per format plus Compare, with the URL choosing the tab', async () => {
    const wrapper = await mountSuspended(RulesPage, { route: '/rules?format=ffg' })
    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs.map((t) => t.text())).toEqual([
      expect.stringContaining('FFG'),
      expect.stringContaining('Apoka'),
      expect.stringContaining('Anything Goes'),
      'Compare',
    ])
    expect(tabs[0]!.text()).toContain('Official')
    expect(tabs[1]!.text()).toContain('Unofficial')
    expect(tabs[0]!.attributes('aria-selected')).toBe('true')

    const panel = wrapper.get(ACTIVE_PANEL)
    expect(panel.get('[data-format]').attributes('data-format')).toBe('ffg')
    const warlords = panel.findAll('[data-testid="warlord-exceptions"] > li')
    expect(warlords.map((w) => w.attributes('data-origin'))).toEqual(['ffg', 'ffg'])
    expect(panel.get('[data-testid="pledges"]').text()).toContain('No pledges in this format')
  })

  it('repeats the shared rules in the Apoka tab and adds its fan-made cards', async () => {
    const wrapper = await mountSuspended(RulesPage, { route: '/rules?format=apoka' })
    const panel = wrapper.get(ACTIVE_PANEL)
    expect(panel.find('[data-testid="alignment-wheel"]').exists()).toBe(true)
    expect(panel.findAll('[data-testid="warlord-exceptions"] > li')).toHaveLength(5)
    expect(panel.get('[data-testid="pledges"]').text()).toContain('Holy Crusade')
    expect(panel.get('[data-testid="pool-facts"]').text()).toContain('15 cards.')
  })

  it('compares the formats and can hide the rules they share', async () => {
    const wrapper = await mountSuspended(RulesPage, { route: '/rules?format=compare' })
    const table = wrapper.get('[data-testid="rules-compare"]')
    const rows = table.findAll('tbody tr')
    expect(rows.length).toBeGreaterThan(10)
    const pool = table.get('tr[data-row="pool"]')
    expect(pool.attributes('data-differs')).toBe('true')
    expect(pool.get('td[data-format="ffg"]').text()).toBe('Official FFG packs only')
    expect(table.get('tr[data-row="minimum"]').attributes('data-differs')).toBe('false')

    await table.get('button[role="switch"]').trigger('click')
    await flushPromises()
    const shown = table.findAll('tbody tr')
    expect(shown.length).toBeLessThan(rows.length)
    expect(shown.every((r) => r.attributes('data-differs') === 'true')).toBe(true)
  })

  it('writes the chosen tab to the URL', async () => {
    const wrapper = await mountSuspended(RulesPage, { route: '/rules' })
    const router = useRouter()
    expect(wrapper.findAll('[role="tab"]')[1]!.attributes('aria-selected')).toBe('true')
    await wrapper.findAll('[role="tab"]')[3]!.trigger('mousedown', { button: 0 })
    await vi.waitFor(() => expect(router.currentRoute.value.query.format).toBe('compare'))
    await flushPromises()
    expect(wrapper.find('[data-testid="rules-compare"]').exists()).toBe(true)
  })
})

describe('formats page advice', () => {
  it('keeps the space between each question and its link', async () => {
    const wrapper = await mountSuspended(FormatsIndex, { route: '/formats' })
    const items = wrapper.findAll('[data-testid="format-advice"] li').map((li) => li.text())
    expect(items).toEqual([
      'New or returning? Play Apoka: it is what most events and online games use.',
      'Only own the official boxes? Play FFG: it keeps to them.',
      'Casual night with friends? Try Anything Goes.',
    ])
  })
})
