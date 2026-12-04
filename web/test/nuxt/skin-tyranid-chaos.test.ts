import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AppWordmark from '~/components/AppWordmark.vue'
import CogitatorPanel from '~/components/CogitatorPanel.vue'
import GiltDivider from '~/components/GiltDivider.vue'
import PuritySeal from '~/components/PuritySeal.vue'
import ServoSkullLoader from '~/components/ServoSkullLoader.vue'

const SKINS = [
  { theme: 'tyranids', skin: 'tyranid', prefix: 'tyr', motion: 'tyr-screen__pulse' },
  { theme: 'chaos', skin: 'chaos', prefix: 'chs', motion: 'chs-screen__tear' },
] as const

describe.each(SKINS)('$skin skin', ({ theme, skin, prefix, motion }) => {
  it('supplies every decorative part', () => {
    for (const part of ['Wordmark', 'Glyph', 'ScreenOverlay', 'Loader'] as const) {
      expect(skinPart(skin, part)).toBeTruthy()
    }
  })

  it('swaps the furniture but keeps names, roles and text', async () => {
    useTheme().theme.value = theme
    expect(useSkin().skin.value).toBe(skin)

    const mark = await mountSuspended(AppWordmark, { props: { size: 'lg' } })
    expect(mark.find(`.${prefix}-wordmark`).exists()).toBe(true)
    expect(mark.find('.wordmark-face').exists()).toBe(false)
    expect(mark.attributes('aria-label')).toBe('Conquest Deckbuilder')
    expect(mark.attributes('role')).toBe('img')
    expect(mark.text()).toContain('DECKBUILDER')
    const bare = await mountSuspended(AppWordmark, { props: { subtitle: false } })
    expect(bare.text()).not.toContain('DECKBUILDER')

    for (const glyph of ['skull', 'cog'] as const) {
      const divider = await mountSuspended(GiltDivider, { props: { glyph, label: 'Rules' } })
      expect(divider.attributes('role')).toBe('separator')
      expect(divider.find('svg').attributes('viewBox')).toBe('0 0 24 24')
      expect(divider.find('svg').attributes('aria-hidden')).toBe('true')
    }

    const screen = await mountSuspended(CogitatorPanel, {
      props: { title: 'Archive status', rows: [{ label: 'Warlords', value: 42 }] },
    })
    const overlay = screen.find(`.${prefix}-screen`)
    expect(overlay.exists()).toBe(true)
    expect(overlay.attributes('aria-hidden')).toBe('true')
    expect(screen.find(`.${motion}`).exists()).toBe(true)
    expect(screen.text()).toContain('Warlords')
    const still = await mountSuspended(CogitatorPanel, { props: { flicker: false } })
    expect(still.find(`.${motion}`).exists()).toBe(false)

    const loader = await mountSuspended(ServoSkullLoader, { props: { label: 'Loading…' } })
    expect(loader.attributes('role')).toBe('status')
    expect(loader.find(`.${prefix}-loader`).exists()).toBe(true)
    expect(loader.text()).toContain('Loading…')

    const seal = await mountSuspended(PuritySeal, { props: { label: 'Signature' } })
    expect(seal.text()).toContain('Signature')
    expect(seal.findAll('svg svg').length).toBe(1)
    useTheme().theme.value = 'ultramarines'
  })
})
