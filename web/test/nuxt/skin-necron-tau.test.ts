import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AppWordmark from '~/components/AppWordmark.vue'
import CogitatorPanel from '~/components/CogitatorPanel.vue'
import GiltDivider from '~/components/GiltDivider.vue'
import PuritySeal from '~/components/PuritySeal.vue'
import ServoSkullLoader from '~/components/ServoSkullLoader.vue'

const SKINS = [
  { theme: 'necrons', skin: 'necron', label: 'Necron' },
  { theme: 'tau', skin: 'tau', label: "T'au" },
] as const

describe.each(SKINS)('$label skin', ({ theme, skin, label }) => {
  it('follows its colour theme and supplies every part', () => {
    useTheme().theme.value = theme
    const { skin: current, current: spec } = useSkin()
    expect(current.value).toBe(skin)
    expect(spec.value.label).toBe(label)
    expect(spec.value.look).not.toContain('not yet styled')
    for (const part of ['Wordmark', 'Glyph', 'ScreenOverlay', 'Loader'] as const) {
      expect(skinPart(skin, part)).toBeTruthy()
    }
    useTheme().theme.value = 'ultramarines'
  })

  it('swaps in its wordmark, glyphs, screen and loader, keeping names and roles', async () => {
    useTheme().theme.value = theme
    const mark = await mountSuspended(AppWordmark, { props: { size: 'xl' } })
    expect(mark.find(`.${skin}-wordmark`).exists()).toBe(true)
    expect(mark.find('.wordmark-face').exists()).toBe(false)
    expect(mark.attributes('aria-label')).toBe('Conquest Deckbuilder')
    expect(mark.attributes('role')).toBe('img')
    expect(mark.text()).toContain('CONQUEST')
    const bare = await mountSuspended(AppWordmark, { props: { size: 'sm', subtitle: false } })
    expect(bare.text()).not.toContain('DECKBUILDER')

    const divider = await mountSuspended(GiltDivider, { props: { label: 'Signature squad' } })
    expect(divider.attributes('role')).toBe('separator')
    expect(divider.find('svg').attributes('viewBox')).toBe('0 0 24 24')
    const cog = await mountSuspended(GiltDivider, { props: { glyph: 'cog' } })
    expect(cog.find('svg path').attributes('d')).not.toBe(divider.find('svg path').attributes('d'))

    const screen = await mountSuspended(CogitatorPanel, {
      props: { title: 'Archive status', rows: [{ label: 'Warlords', value: 42 }] },
    })
    const overlay = screen.find(`.${skin}-screen`)
    expect(overlay.exists()).toBe(true)
    expect(overlay.attributes('aria-hidden')).toBe('true')
    expect(screen.text()).toContain('Warlords')
    expect(screen.text()).toContain('42')
    const sweep = skin === 'necron' ? '.necron-screen__sweep' : '.tau-screen__shimmer'
    expect(screen.find(sweep).exists()).toBe(true)
    const still = await mountSuspended(CogitatorPanel, { props: { flicker: false } })
    expect(still.find(sweep).exists()).toBe(false)

    const loader = await mountSuspended(ServoSkullLoader, { props: { label: 'Loading…' } })
    expect(loader.attributes('role')).toBe('status')
    expect(loader.find(`.${skin}-loader`).exists()).toBe(true)
    expect(loader.find(`.${skin}-loader`).attributes('aria-hidden')).toBe('true')
    expect(loader.text()).toContain('Loading…')

    const seal = await mountSuspended(PuritySeal, { props: { label: 'Signature' } })
    expect(seal.text()).toContain('Signature')
    expect(seal.findAll('svg svg').length).toBe(1)
    useTheme().theme.value = 'ultramarines'
  })
})
