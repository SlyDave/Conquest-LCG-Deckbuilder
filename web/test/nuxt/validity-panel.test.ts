import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ValidityPanel from '~/components/builder/ValidityPanel.vue'

describe('validity panel', () => {
  it('shows the count, a status and each issue with a friendly heading', async () => {
    const wrapper = await mountSuspended(ValidityPanel, {
      props: {
        minimum: 50,
        validation: {
          valid: false,
          errors: [
            {
              code: 'deck.too_few_cards',
              severity: 'error',
              message: 'The deck has 42 cards; it needs at least 50.',
            },
            {
              code: 'card.too_many_copies',
              severity: 'error',
              message: 'A deck may include at most 3 copies of Scout; this one has 4.',
              card: 'scout',
            },
          ],
          warnings: [
            {
              code: 'card.banned',
              severity: 'warning',
              message: 'Doom is banned in the Apoka format.',
              card: 'doom',
            },
          ],
          counts: { total: 42, main: 38, signature: 4 },
        },
      },
    })
    expect(wrapper.get('[data-testid="validity-total"]').text()).toBe('42')
    expect(wrapper.get('[data-testid="validity-status"]').text()).toContain('not legal')
    const issues = wrapper.findAll('[data-testid="validity-issues"] > li')
    expect(issues).toHaveLength(3)
    expect(issues[0]!.text()).toContain('Too few cards')
    expect(issues[0]!.text()).toContain('it needs at least 50')
    expect(issues[1]!.text()).toContain('Too many copies')
    expect(issues[2]!.attributes('data-severity')).toBe('warning')
    expect(issues[2]!.text()).toContain('Banned card')

    await issues[1]!.get('button').trigger('click')
    expect(wrapper.emitted('focusCard')).toEqual([['scout']])
  })

  it('says so when the deck is legal', async () => {
    const wrapper = await mountSuspended(ValidityPanel, {
      props: {
        validation: {
          valid: true,
          errors: [],
          warnings: [],
          counts: { total: 50, main: 42, signature: 8 },
        },
        source: 'server',
      },
    })
    expect(wrapper.get('[data-testid="validity-status"]').text()).toContain('Deck is legal')
    expect(wrapper.text()).toContain('Confirmed by server')
    expect(wrapper.text()).toContain('No faults detected')
  })
})
