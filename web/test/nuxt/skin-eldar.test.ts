import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AppWordmark from '~/components/AppWordmark.vue'
import CogitatorPanel from '~/components/CogitatorPanel.vue'
import GiltDivider from '~/components/GiltDivider.vue'
import PlatePanel from '~/components/PlatePanel.vue'
import PuritySeal from '~/components/PuritySeal.vue'
import ServoSkullLoader from '~/components/ServoSkullLoader.vue'

const SKINS = [
  { theme: 'dark-eldar', skin: 'dark-eldar', prefix: 'de', flash: 'de-screen__shardlight' },
  { theme: 'eldar', skin: 'eldar', prefix: 'eldar', flash: 'eldar-screen__shimmer' },
] as const

describe.each(SKINS)('$skin skin', ({ theme, skin, prefix, flash }) => {
  it('supplies every part', () => {
    for (const part of ['Wordmark', 'Glyph', 'ScreenOverlay', 'PlateDecor', 'Loader'] as const) {
      expect(skinPart(skin, part)).toBeTruthy()
    }
  })

  it('swaps the furniture and keeps names, roles and text', async () => {
    useTheme().theme.value = theme
    expect(useSkin().skin.value).toBe(skin)

    const mark = await mountSuspended(AppWordmark, { props: { size: 'xl' } })
    expect(mark.find(`.${prefix}-wordmark`).exists()).toBe(true)
    expect(mark.find('.wordmark-face').exists()).toBe(false)
    expect(mark.attributes('aria-label')).toBe('Conquest Deckbuilder')
    expect(mark.attributes('role')).toBe('img')
    expect(mark.text()).toContain('DECKBUILDER')
    const bare = await mountSuspended(AppWordmark, { props: { size: 'sm', subtitle: false } })
    expect(bare.text()).not.toContain('DECKBUILDER')

    const divider = await mountSuspended(GiltDivider, { props: { label: 'Signature squad' } })
    expect(divider.attributes('role')).toBe('separator')
    expect(divider.findAll('svg path').length).toBeGreaterThan(1)

    const screen = await mountSuspended(CogitatorPanel, {
      props: { title: 'Archive status', rows: [{ label: 'Warlords', value: 42 }] },
    })
    expect(screen.find(`.${prefix}-screen`).attributes('aria-hidden')).toBe('true')
    expect(screen.find(`.${flash}`).exists()).toBe(true)
    expect(screen.text()).toContain('Warlords')
    const still = await mountSuspended(CogitatorPanel, { props: { flicker: false } })
    expect(still.find(`.${flash}`).exists()).toBe(false)

    const plate = await mountSuspended(PlatePanel, {
      props: { title: 'Card profile' },
      slots: { default: () => 'Attack 2' },
    })
    expect(plate.find(`.${prefix}-plate`).attributes('aria-hidden')).toBe('true')
    expect(plate.find('h2').text()).toBe('Card profile')
    expect(plate.text()).toContain('Attack 2')

    const loader = await mountSuspended(ServoSkullLoader, { props: { label: 'Loading…' } })
    expect(loader.attributes('role')).toBe('status')
    expect(loader.find(`.${prefix}-loader`).exists()).toBe(true)
    expect(loader.text()).toContain('Loading…')

    const seal = await mountSuspended(PuritySeal, { props: { label: 'Signature', glyph: 'cog' } })
    expect(seal.text()).toContain('Signature')
    expect(seal.findAll('svg svg').length).toBe(1)
    useTheme().theme.value = 'ultramarines'
  })
})
