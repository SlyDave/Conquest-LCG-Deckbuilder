import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { readBody } from 'h3'
import ImportForm from '~/components/builder/ImportForm.vue'

let received: unknown = null
registerEndpoint('/api/v1/decks/import', {
  method: 'POST',
  handler: async (event) => {
    received = await readBody(event)
    return {
      deck: {
        name: 'Imported',
        warlord: 'captain-cato-sicarius',
        allyFaction: null,
        pledge: null,
        synapse: null,
        format: 'apoka',
        cards: [{ slug: 'scout', quantity: 3 }],
      },
      validation: {
        valid: false,
        errors: [
          { code: 'deck.too_few_cards', severity: 'error', message: 'The deck has 7 cards.' },
        ],
        warnings: [],
        counts: { main: 3, signature: 4, pledge: 0, synapse: 0, total: 7, byType: {} },
      },
      unresolved: [
        { name: 'Mystery Card', quantity: 2 },
        { name: 'Unknown Thing', quantity: 1 },
      ],
      notes: ['Read 3 lines.'],
    }
  },
})

describe('import form', () => {
  it('sends the list and lists the names it could not match', async () => {
    const wrapper = await mountSuspended(ImportForm)
    await wrapper.get('textarea').setValue('3x Scout\n2x Mystery Card')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(received).toMatchObject({ format: 'conquestdb', text: '3x Scout\n2x Mystery Card' })
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="import-unresolved"]').exists()).toBe(true),
    )
    const unresolved = wrapper.get('[data-testid="import-unresolved"]')
    expect(unresolved.text()).toContain('2 lines not recognised')
    expect(unresolved.text()).toContain('2× Mystery Card')
    expect(unresolved.text()).toContain('1× Unknown Thing')
    expect(wrapper.text()).toContain('Read 3 lines.')
    expect(wrapper.text()).toContain('Too few cards')
    expect(wrapper.find('[data-testid="import-open"]').exists()).toBe(true)
  })

  it('asks for a list before sending', async () => {
    const wrapper = await mountSuspended(ImportForm)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('Paste a deck list or choose a file first.')
  })
})
