import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import CardPage from '~/pages/cards/[slug].vue'
import { catoDetail } from './fixtures'
import { withApp } from './with-app'

registerEndpoint('/api/v1/cards/captain-cato-sicarius', () => catoDetail())
registerEndpoint('/api/v1/cards/Captain_Cato_Sicarius', () => catoDetail())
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

  it('redirects an old-site card code to the canonical URL', async () => {
    await mountSuspended(withApp(CardPage), { route: '/cards/Captain_Cato_Sicarius' })
    await flushPromises()
    expect(useRouter().currentRoute.value.path).toBe('/cards/captain-cato-sicarius')
  })
})
