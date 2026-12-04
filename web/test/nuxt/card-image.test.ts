import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import CardImage from '~/components/CardImage.vue'
import { createCardImageResolver } from '~/utils/card-images'

vi.mock('#image-manifest', () => ({
  default: {
    'cards/aunlen': 'aaaa111111',
    'cards/aunlen.bloodied': 'bbbb222222',
    'planets/anshan': 'cccc333333',
  },
}))

describe('card image URLs', () => {
  const resolver = createCardImageResolver({
    'cards/aunlen': 'aaaa111111',
    'cards/aunlen.errata-apoka': 'dddd444444',
  })

  it('builds hashed WebP URLs per size and variant', () => {
    expect(resolver.url('aunlen')).toBe('/images/cards/aunlen.aaaa111111.thumb.webp')
    expect(resolver.url('aunlen', { size: 'full', variant: 'errata-apoka' })).toBe(
      '/images/cards/aunlen.errata-apoka.dddd444444.full.webp',
    )
    expect(resolver.srcset('aunlen')).toBe(
      '/images/cards/aunlen.aaaa111111.thumb.webp 240w, /images/cards/aunlen.aaaa111111.full.webp 730w',
    )
  })

  it('returns null for images that do not exist', () => {
    expect(resolver.url('aunlen', { variant: 'bloodied' })).toBeNull()
    expect(resolver.url('nobody')).toBeNull()
    expect(resolver.has('aunlen', { variant: 'errata-apoka' })).toBe(true)
  })
})

describe('CardImage', () => {
  it('renders a lazy 5:7 image with alt text', async () => {
    const wrapper = await mountSuspended(CardImage, { props: { slug: 'aunlen', name: 'Aunlen' } })
    const img = wrapper.get('img')
    expect(img.attributes('src')).toBe('/images/cards/aunlen.aaaa111111.thumb.webp')
    expect(img.attributes('alt')).toBe('Aunlen')
    expect(img.attributes('loading')).toBe('lazy')
    expect(img.attributes('width')).toBe('240')
    expect(img.attributes('height')).toBe('336')
    expect(img.attributes('srcset')).toContain('730w')
    expect(wrapper.attributes('style')).toContain('aspect-ratio: 5 / 7')
  })

  it('switches to the bloodied side and labels it', async () => {
    const wrapper = await mountSuspended(CardImage, {
      props: { slug: 'aunlen', name: 'Aunlen', variant: 'bloodied', size: 'full' },
    })
    const img = wrapper.get('img')
    expect(img.attributes('src')).toBe('/images/cards/aunlen.bloodied.bbbb222222.full.webp')
    expect(img.attributes('alt')).toBe('Aunlen (bloodied)')
  })

  it('falls back to the front when the variant does not exist', async () => {
    const wrapper = await mountSuspended(CardImage, {
      props: { slug: 'aunlen', name: 'Aunlen', variant: 'errata-apoka' },
    })
    expect(wrapper.get('img').attributes('src')).toContain('aunlen.aaaa111111')
    expect(wrapper.attributes('data-variant')).toBe('front')
  })

  it('shows a labelled placeholder when the image is missing', async () => {
    const wrapper = await mountSuspended(CardImage, {
      props: { slug: 'missing', name: 'Lost Card' },
    })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(
      'Lost Card (image unavailable)',
    )
  })
})
