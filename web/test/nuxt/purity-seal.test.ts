import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent, h } from 'vue'
import PuritySeal from '~/components/PuritySeal.vue'

describe('PuritySeal', () => {
  it('shows its label as readable text with a decorative seal', async () => {
    const wrapper = await mountSuspended(PuritySeal, { props: { label: 'Valid deck' } })
    expect(wrapper.text()).toBe('Valid deck')
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
  })

  it('gives each seal its own gradient id', async () => {
    const Pair = defineComponent({
      render: () =>
        h('div', [
          h(PuritySeal, { label: 'Loyal' }),
          h(PuritySeal, { label: 'Signature', glyph: 'cog' }),
        ]),
    })
    const wrapper = await mountSuspended(Pair)
    const [idA, idB] = wrapper.findAll('radialGradient').map((g) => g.attributes('id'))
    expect(idA).toBeTruthy()
    expect(idA).not.toBe(idB)
    expect(wrapper.get('svg > path').attributes('fill')).toBe(`url(#${idA})`)
  })

  it('supports a small size', async () => {
    const wrapper = await mountSuspended(PuritySeal, { props: { label: 'Loyal', size: 'sm' } })
    expect(wrapper.get('svg').classes()).toContain('size-6')
  })
})
