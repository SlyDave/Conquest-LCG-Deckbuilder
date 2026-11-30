import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import CardFrame from '~/components/creator/CardFrame.vue'
import {
  defaultDesign,
  exampleDesign,
  fileStem,
  layoutCardText,
  parseDesign,
  serializeDesign,
  unbracket,
  type CardDesign,
} from '~/utils/card-creator'

// Deterministic widths: 10 px per character at any size.
const measure = (text: string) => text.length * 10

function design(overrides: Partial<CardDesign> = {}): CardDesign {
  return { ...exampleDesign(), ...overrides }
}

describe('card frame preview', () => {
  it('renders every filled-in field of an army unit', async () => {
    const wrapper = await mountSuspended(CardFrame, { props: { design: design(), measure } })
    expect(wrapper.get('[data-testid="card-name"]').text()).toBe('Brother-Sergeant Vael')
    expect(wrapper.find('[data-testid="unique-marker"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="card-cost"]').text()).toContain('3')
    expect(wrapper.get('[data-testid="card-type-line"]').text()).toBe('ARMY UNIT')
    expect(wrapper.get('[data-testid="card-loyalty"]').text()).toContain('LOYAL')
    expect(wrapper.get('[data-testid="card-attack"]').text()).toContain('3')
    expect(wrapper.get('[data-testid="card-health"]').text()).toContain('4')
    expect(wrapper.findAll('[data-testid="card-shields"] path')).toHaveLength(2)

    const text = wrapper.get('[data-testid="card-text"]')
    const triggers = text.findAll('text[data-kind="trigger"]').map((t) => t.text())
    expect(triggers).toEqual(
      expect.arrayContaining(['Soldier. Veteran.', 'Reaction:', 'Combat Action:']),
    )
    expect(text.find('[data-symbol="resource"]').exists()).toBe(true)
    expect(text.text()).toContain('Hold the line until the last bolt is spent.')
    expect(wrapper.get('[data-testid="card-illustrator"]').text()).toBe('Illus. Your name here')
    expect(wrapper.get('[data-testid="card-disclaimer"]').text()).toBe(
      'Custom card – not an official card',
    )
  })

  it('renders bracketed symbol tokens as symbols', async () => {
    const wrapper = await mountSuspended(CardFrame, {
      props: { design: design({ text: 'Gain 2 [RESOURCE] and 1 [FAITH].' }), measure },
    })
    const text = wrapper.get('[data-testid="card-text"]')
    expect(text.find('[data-symbol="resource"]').exists()).toBe(true)
    expect(text.find('[data-symbol="faith"]').exists()).toBe(true)
    expect(text.text()).not.toContain('[')
  })

  it('shows the bloodied side of a warlord', async () => {
    const warlord = design({
      type: 'warlord',
      loyalty: 'signature',
      attack: 2,
      health: 7,
      text: 'Hale text.',
      warlord: {
        startingHand: 7,
        startingResources: 6,
        bloodiedAttack: 1,
        bloodiedHealth: 5,
        bloodiedText: 'Bloodied text.',
      },
    })
    const hale = await mountSuspended(CardFrame, { props: { design: warlord, measure } })
    expect(hale.get('[data-testid="card-health"]').text()).toContain('7')
    expect(hale.get('[data-testid="warlord-start"]').text()).toContain('6')
    expect(hale.find('[data-testid="card-cost"]').exists()).toBe(false)
    expect(hale.get('[data-testid="card-text"]').text()).toContain('Hale text.')

    const bloodied = await mountSuspended(CardFrame, {
      props: { design: warlord, side: 'bloodied', measure },
    })
    expect(bloodied.attributes('data-side')).toBe('bloodied')
    expect(bloodied.get('[data-testid="card-type-line"]').text()).toBe('WARLORD · BLOODIED')
    expect(bloodied.get('[data-testid="card-health"]').text()).toContain('5')
    expect(bloodied.get('[data-testid="card-text"]').text()).toContain('Bloodied text.')
  })

  it('draws planets landscape with their rewards and icons', async () => {
    const planet = design({
      type: 'planet',
      name: 'Vael Prime',
      planet: { cards: 2, resources: 1, material: true, strongpoint: false, technology: true },
    })
    const wrapper = await mountSuspended(CardFrame, { props: { design: planet, measure } })
    expect(wrapper.attributes('viewBox')).toBe('0 0 1050 750')
    const rewards = wrapper.get('[data-testid="planet-rewards"]')
    expect(rewards.findAll('[data-icon]').map((g) => g.attributes('data-icon'))).toEqual([
      'material',
      'technology',
    ])
    expect(wrapper.find('[data-testid="card-type-line"]').exists()).toBe(false)
  })
})

describe('card design JSON', () => {
  it('round-trips a design, artwork included', () => {
    const original = design({
      art: {
        src: 'blob:http://localhost/123',
        naturalWidth: 1200,
        naturalHeight: 900,
        zoom: 1.5,
        offsetX: -20,
        offsetY: 12,
      },
    })
    const art = 'data:image/png;base64,iVBORw0KGgo='
    const result = parseDesign(serializeDesign(original, art))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.design).toEqual({ ...original, art: { ...original.art, src: art } })
  })

  it('rejects files that are not saved designs, and drops non-image artwork', () => {
    expect(parseDesign('not json')).toEqual({ ok: false, error: 'That file is not valid JSON.' })
    expect(parseDesign('{"format":"other"}').ok).toBe(false)
    const sneaky = JSON.parse(serializeDesign(defaultDesign(), null))
    sneaky.design.art.src = 'javascript:alert(1)'
    const result = parseDesign(JSON.stringify(sneaky))
    expect(result.ok && result.design.art.src).toBe(null)
  })

  it('makes safe file names', () => {
    expect(fileStem('Brother-Sergeant Vael’s Oath!')).toBe('brother-sergeant-vael-s-oath')
    expect(fileStem('***')).toBe('custom-card')
  })
})

describe('card text layout', () => {
  it('wraps to the box and shrinks the font until it fits', () => {
    const long = 'Reaction: ' + 'word '.repeat(80)
    const laid = layoutCardText({ text: long }, { width: 300, height: 200 }, { measure })
    expect(laid.lines.every((l) => l.width <= 300)).toBe(true)
    expect(laid.lines[0]!.runs[0]).toMatchObject({ kind: 'trigger', text: 'Reaction:' })
    expect(laid.fontSize).toBeLessThan(30)
  })

  it('unbrackets symbol tokens without breaking punctuation', () => {
    expect(unbracket('gain 1[RESOURCE].')).toBe('gain 1 RESOURCE.')
    expect(unbracket('[UNKNOWN] stays')).toBe('[UNKNOWN] stays')
  })
})
