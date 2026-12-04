import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AppWordmark from '~/components/AppWordmark.vue'
import CogitatorPanel from '~/components/CogitatorPanel.vue'
import GiltDivider from '~/components/GiltDivider.vue'
import PuritySeal from '~/components/PuritySeal.vue'
import ServoSkullLoader from '~/components/ServoSkullLoader.vue'

const settle = () => new Promise((resolve) => setTimeout(resolve, 30))

describe('faction skin', () => {
  it('follows the colour theme', () => {
    const { theme } = useTheme()
    const { skin, current } = useSkin()
    theme.value = 'ultramarines'
    expect(skin.value).toBe('imperial')
    theme.value = 'evil-sunz'
    expect(skin.value).toBe('ork')
    expect(current.value.label).toBe('Ork kustom')
    theme.value = 'ultramarines'
    expect(skin.value).toBe('imperial')
  })

  it('puts the skin on <html data-skin> next to data-theme', async () => {
    useTheme().theme.value = 'goffs'
    await settle()
    expect(document.documentElement.getAttribute('data-theme')).toBe('goffs')
    expect(document.documentElement.getAttribute('data-skin')).toBe('ork')
    useTheme().theme.value = 'astra-militarum'
    await settle()
    expect(document.documentElement.getAttribute('data-skin')).toBe('imperial')
  })

  it('looks up parts by skin, with imperial falling back to the shared markup', () => {
    expect(skinPart('ork', 'Wordmark')).toBeTruthy()
    expect(skinPart('ork', 'Glyph')).toBeTruthy()
    expect(skinPart('ork', 'ScreenOverlay')).toBeTruthy()
    expect(skinPart('ork', 'Loader')).toBeTruthy()
    expect(skinPart('imperial', 'Wordmark')).toBeUndefined()
  })

  it('keeps the imperial wordmark, divider and screens by default', async () => {
    useTheme().theme.value = 'ultramarines'
    const mark = await mountSuspended(AppWordmark)
    expect(mark.find('.wordmark-face').exists()).toBe(true)
    expect(mark.find('.ork-wordmark').exists()).toBe(false)
    const screen = await mountSuspended(CogitatorPanel, { props: { title: 'Archive status' } })
    expect(screen.find('.ork-screen').exists()).toBe(false)
  })

  it('swaps in the Ork wordmark, glyphs, cracked screen and loader for clan themes', async () => {
    useTheme().theme.value = 'goffs'
    const mark = await mountSuspended(AppWordmark, { props: { size: 'xl' } })
    expect(mark.find('.ork-wordmark').exists()).toBe(true)
    expect(mark.find('.wordmark-face').exists()).toBe(false)
    // The accessible name stays on the shared wrapper.
    expect(mark.attributes('aria-label')).toBe('Conquest Deckbuilder')
    expect(mark.attributes('role')).toBe('img')

    const divider = await mountSuspended(GiltDivider, { props: { label: 'Signature squad' } })
    expect(divider.attributes('role')).toBe('separator')
    expect(divider.findAll('svg path').length).toBeGreaterThan(1)

    const screen = await mountSuspended(CogitatorPanel, {
      props: { title: 'Archive status', rows: [{ label: 'Warlords', value: 42 }] },
    })
    expect(screen.find('.ork-screen').exists()).toBe(true)
    expect(screen.find('.ork-screen').attributes('aria-hidden')).toBe('true')
    expect(screen.find('.ork-screen__bar').exists()).toBe(true)
    expect(screen.text()).toContain('Warlords')
    const still = await mountSuspended(CogitatorPanel, { props: { flicker: false } })
    expect(still.attributes('data-flicker')).toBe('false')
    expect(still.find('.ork-screen__bar').exists()).toBe(false)

    const loader = await mountSuspended(ServoSkullLoader, { props: { label: 'Lootin’…' } })
    expect(loader.attributes('role')).toBe('status')
    expect(loader.find('.ork-loader').exists()).toBe(true)
    expect(loader.text()).toContain('Lootin’…')

    const seal = await mountSuspended(PuritySeal, { props: { label: 'Signature' } })
    expect(seal.text()).toContain('Signature')
    expect(seal.findAll('svg svg').length).toBe(1)
    useTheme().theme.value = 'ultramarines'
  })
})
