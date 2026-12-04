import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AlignmentWheel from '~/components/formats/AlignmentWheel.vue'

describe('alignment wheel', () => {
  it('draws the seven wheel factions with accessible ally descriptions', async () => {
    const wrapper = await mountSuspended(AlignmentWheel)
    const nodes = wrapper.findAll('.wheel-node')
    expect(nodes.map((n) => n.attributes('data-faction'))).toEqual([
      'astra-militarum',
      'space-marines',
      'tau',
      'eldar',
      'dark-eldar',
      'chaos',
      'orks',
    ])
    expect(nodes.every((n) => n.attributes('data-state') === 'idle')).toBe(true)
    expect(wrapper.get('[data-faction="space-marines"]').attributes('aria-label')).toBe(
      'Space Marines: may ally with Astra Militarum or Tau',
    )
  })

  it('highlights the two neighbours of the focused faction', async () => {
    const wrapper = await mountSuspended(AlignmentWheel)
    await wrapper.get('[data-faction="orks"]').trigger('focus')
    const state = (f: string) => wrapper.get(`[data-faction="${f}"]`).attributes('data-state')
    expect(state('orks')).toBe('active')
    // The wheel wraps: Orks sit between Chaos and Astra Militarum.
    expect(state('chaos')).toBe('ally')
    expect(state('astra-militarum')).toBe('ally')
    expect(state('tau')).toBe('idle')
    expect(wrapper.findAll('line[data-lit="true"]')).toHaveLength(2)
    expect(wrapper.get('[data-testid="wheel-caption"]').text()).toBe(
      'Orks may take Chaos or Astra Militarum as its ally.',
    )

    await wrapper.get('[data-faction="orks"]').trigger('blur')
    expect(state('chaos')).toBe('idle')
  })

  it('keeps a faction selected after a click or key press', async () => {
    const wrapper = await mountSuspended(AlignmentWheel)
    const eldar = wrapper.get('[data-faction="eldar"]')
    await eldar.trigger('keydown', { key: 'Enter' })
    expect(eldar.attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-faction="tau"]').attributes('data-state')).toBe('ally')
    expect(wrapper.get('[data-faction="dark-eldar"]').attributes('data-state')).toBe('ally')
    await eldar.trigger('click')
    expect(eldar.attributes('aria-pressed')).toBe('false')
  })
})

describe('alignment wheel caption', () => {
  it('reserves room for the longest caption so the layout does not move', async () => {
    const wrapper = await mountSuspended(AlignmentWheel)
    const ghosts = wrapper.findAll('figcaption [aria-hidden="true"]')
    // The prompt plus one caption per faction, all laid in the same grid cell.
    expect(ghosts).toHaveLength(8)
    expect(ghosts.map((g) => g.text())).toContain(
      'Astra Militarum may take Orks or Space Marines as its ally.',
    )
    expect(ghosts.every((g) => g.classes('invisible'))).toBe(true)
  })
})
