import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import PacksPage from '~/pages/packs/index.vue'
import { withApp } from './with-app'

vi.mock('#image-manifest', () => ({
  default: { 'packs/the-scourge': 'abcd123456' },
}))

const pack = (slug: string, name: string, releaseOrder: number) => ({
  slug,
  name,
  kind: 'war-pack' as const,
  releaseOrder,
  official: true,
  cycle: { slug: 'warlord-cycle', name: 'Warlord Cycle', official: true, source: null },
  cardCount: 20,
  copyCount: 60,
  planetCount: 0,
})

registerEndpoint('/api/v1/cycles', () => ({
  items: [
    {
      slug: 'warlord-cycle',
      name: 'Warlord Cycle',
      releaseOrder: 2,
      official: true,
      source: null,
      packs: [
        {
          slug: 'the-howl-of-blackmane',
          name: 'The Howl of Blackmane',
          releaseOrder: 2,
          kind: 'war-pack',
        },
        { slug: 'the-scourge', name: 'The Scourge', releaseOrder: 3, kind: 'war-pack' },
      ],
    },
  ],
}))
registerEndpoint('/api/v1/packs', () => ({
  items: [
    pack('the-howl-of-blackmane', 'The Howl of Blackmane', 2),
    pack('the-scourge', 'The Scourge', 3),
  ],
}))

describe('packs page', () => {
  it('shows a pack’s box art between its title and card counts, when there is one', async () => {
    const wrapper = await mountSuspended(withApp(PacksPage))
    const scourge = wrapper.get('[data-pack="the-scourge"]')
    const art = scourge.get('img[data-testid="pack-art"]')
    expect(art.attributes('src')).toBe('/images/packs/the-scourge.abcd123456.thumb.webp')
    expect(art.attributes('srcset')).toContain('/images/packs/the-scourge.abcd123456.full.webp')
    expect(art.attributes('alt')).toBe('The Scourge box art')

    const html = scourge.html()
    const title = html.indexOf('The Scourge</span>')
    const image = html.indexOf('data-testid="pack-art"')
    const counts = html.indexOf('20 cards')
    expect(title).toBeGreaterThan(-1)
    expect(title).toBeLessThan(image)
    expect(image).toBeLessThan(counts)

    // Each pack shows its cycle's set symbol beside its name.
    const symbols = wrapper.findAll('svg[data-testid="pack-symbol"]')
    expect(symbols.map((s) => s.attributes('data-cycle'))).toEqual([
      'warlord-cycle',
      'warlord-cycle',
    ])

    // No art for a pack: no empty image.
    expect(wrapper.get('[data-pack="the-howl-of-blackmane"]').find('img').exists()).toBe(false)
  })
})
