import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import CardPage from '~/pages/cards/[slug].vue'
import { catoDetail } from './fixtures'
import { withApp } from './with-app'
import { UTooltip } from '#components'

registerEndpoint('/api/v1/cards/captain-cato-sicarius', () => catoDetail())
registerEndpoint('/api/v1/cards/Captain_Cato_Sicarius', () => catoDetail())
registerEndpoint('/api/v1/cards/da-sharpy', () => ({
  ...catoDetail(),
  slug: 'da-sharpy',
  name: 'Da Sharpy',
  type: 'army',
  loyalty: 'common',
  warlord: null,
  traits: ['Vehicle'],
  keywords: [{ keyword: 'sweep', value: 2 }],
  text: 'Sweep (2).',
}))
registerEndpoint('/api/v1/card-facets', () => ({
  traits: [{ name: 'Vehicle', count: 73, total: 73, mentions: 28 }],
  keywords: [{ keyword: 'sweep', count: 4, total: 4 }],
}))
registerEndpoint('/api/v1/formats', () => ({
  items: [{ slug: 'standard', name: 'Standard', description: null, bannedCount: 15 }],
}))

describe('card page', () => {
  it('renders stats, rules text, the signature squad and FAQs', async () => {
    const wrapper = await mountSuspended(withApp(CardPage), {
      route: '/cards/captain-cato-sicarius',
    })
    expect(wrapper.get('h1').text()).toContain('Captain Cato Sicarius')
    expect(wrapper.get('[data-testid="card-text"] strong').text()).toBe('Reaction:')

    const squad = wrapper.get('[data-testid="signature-squad"]')
    const links = squad.findAll('a')
    expect(links.map((a) => a.attributes('href'))).toEqual([
      '/cards/catos-stronghold',
      '/cards/sicariuss-chosen',
    ])
    expect(links[1]!.text()).toContain('×4')
    expect(wrapper.get('[data-testid="warlord"]').text()).toContain('Starting hand')

    const rulings = wrapper.get('[data-testid="rulings"]')
    expect(rulings.text()).toContain('How do I resolve an endless loop with Forward Barracks?')
    expect(rulings.get('strong').text()).toBe('time')
    expect(rulings.find('a[href="/cards/forward-barracks"]').exists()).toBe(true)
    // FAQ filed under another card that names this one.
    expect(rulings.text()).toContain('Can Syren exhaust Cato?')
    expect(rulings.find('a[href="/cards/syren-zythlex"]').exists()).toBe(true)

    expect(wrapper.find('[data-testid="variant-bloodied"]').exists()).toBe(true)
    await flushPromises()
    expect(wrapper.get('[data-testid="legality"]').text()).toContain('Legal')
  })

  it('explains traits and keywords in tooltips without breaking their links', async () => {
    const wrapper = await mountSuspended(withApp(CardPage), { route: '/cards/da-sharpy' })
    await flushPromises()
    const tips = () => wrapper.findAllComponents(UTooltip).map((t) => String(t.props('text') ?? ''))

    // Profile: the trait and keyword stay links to the card search.
    const trait = wrapper.get('[data-testid="card-traits"] a[data-trait="Vehicle"]')
    expect(trait.attributes('href')).toBe('/cards?trait=Vehicle')
    const keyword = wrapper.get('[data-testid="card-keywords"] a[data-keyword="sweep"]')
    expect(keyword.attributes('href')).toBe('/cards?keyword=sweep')
    expect(keyword.text()).toBe('Sweep (2)')

    // The trait tooltip counts cards from the catalogue facets; the keyword one uses the value.
    expect(tips()).toContain(
      'Vehicle: a trait. Traits have no effect on their own, but other cards refer to them. 73 cards have it, and 28 name it in their text. ' +
        'Gorzod’s Orks decks may include common Vehicle army units from Astra Militarum and Space Marines.',
    )
    expect(tips().filter((t) => t.startsWith('Sweep (2): '))).toHaveLength(2) // profile + text
    // Rules text: the keyword is bold and focusable.
    const inText = wrapper.get('[data-testid="card-text"] [data-keyword="sweep"]')
    expect(inText.attributes('tabindex')).toBe('0')
    expect(inText.get('strong').text()).toBe('Sweep (2)')
  })

  it('redirects an old-site card code to the canonical URL', async () => {
    await mountSuspended(withApp(CardPage), { route: '/cards/Captain_Cato_Sicarius' })
    await flushPromises()
    expect(useRouter().currentRoute.value.path).toBe('/cards/captain-cato-sicarius')
  })

  it('shows the set symbol of the card’s cycle beside its pack and cycle', async () => {
    const wrapper = await mountSuspended(withApp(CardPage), {
      route: '/cards/captain-cato-sicarius',
    })
    for (const id of ['pack-symbol', 'cycle-symbol']) {
      const symbol = wrapper.get(`svg[data-testid="${id}"]`)
      expect(symbol.attributes('data-cycle')).toBe('core-set')
      // The pack and cycle names are printed beside it, so it is not read out.
      expect(symbol.attributes('aria-hidden')).toBe('true')
    }
  })
})
