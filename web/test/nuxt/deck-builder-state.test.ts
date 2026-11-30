import { beforeEach, describe, expect, it } from 'vitest'
import { BUILDER_STORAGE_KEY, useDeckBuilder } from '~/composables/useDeckBuilder'
import { summary } from './fixtures'
import { sampleDeck, squadCard, warlordCard } from './deck-fixtures'

function fresh() {
  localStorage.clear()
  const builder = useDeckBuilder()
  builder.discard()
  useState('deck-builder-hydrated').value = false
  return builder
}

describe('deck builder state', () => {
  beforeEach(() => {
    fresh()
  })

  it('starts a draft from a warlord with its signature squad', () => {
    const builder = useDeckBuilder()
    builder.start(warlordCard(), [squadCard()])
    expect(builder.draft.value?.warlord).toBe('captain-cato-sicarius')
    expect(builder.draft.value?.name).toBe('Captain Cato Sicarius')
    expect(builder.squad.value.map((m) => [m.slug, m.quantity])).toEqual([['sicariuss-chosen', 4]])
    expect(builder.validation.value?.counts.signature).toBe(4)
  })

  it('adds and removes copies, honouring the copy limit', () => {
    const builder = useDeckBuilder()
    builder.start(warlordCard(), [squadCard()])
    const scout = summary({ slug: 'scout', name: 'Scout' })
    expect(builder.add(scout).ok).toBe(true)
    expect(builder.add(scout).ok).toBe(true)
    expect(builder.add(scout).ok).toBe(true)
    const fourth = builder.add(scout)
    expect(fourth.ok).toBe(false)
    expect(fourth.reason).toContain('at most 3 copies')
    expect(builder.quantity('scout')).toBe(3)
    expect(builder.sections.value.army.map((l) => l.quantity)).toEqual([3])

    builder.remove('scout')
    expect(builder.quantity('scout')).toBe(2)
    builder.remove('scout')
    builder.remove('scout')
    expect(builder.quantity('scout')).toBe(0)
    expect(builder.draft.value?.cards).toEqual([])
  })

  it('refuses cards the rules engine forbids and fills the pledge slot', () => {
    const builder = useDeckBuilder()
    builder.start(warlordCard(), [squadCard()])
    const loyalOrk = summary({
      slug: 'ork-boy',
      name: 'Ork Boy',
      faction: 'orks',
      loyalty: 'loyal',
    })
    const refused = builder.add(loyalOrk)
    expect(refused.ok).toBe(false)
    expect(refused.reason).toContain('loyal Orks card')

    const pledge = summary({
      slug: 'a-pledge',
      name: 'A Pledge',
      type: 'support',
      isPledge: true,
      deckLimit: 1,
    })
    expect(builder.add(pledge).ok).toBe(true)
    expect(builder.draft.value?.pledge).toBe('a-pledge')
    expect(builder.draft.value?.cards).toEqual([])
    builder.remove('a-pledge')
    expect(builder.draft.value?.pledge).toBeNull()
  })

  it('drops an ally the new warlord may not take when the warlord changes', () => {
    const builder = useDeckBuilder()
    builder.start(warlordCard(), [squadCard()])
    builder.setAlly('astra-militarum')
    expect(builder.draft.value?.allyFaction).toBe('astra-militarum')
    // Not a neighbour on the wheel: ignored.
    builder.setAlly('orks')
    expect(builder.draft.value?.allyFaction).toBeNull()
    builder.setAlly('tau')
    expect(builder.draft.value?.allyFaction).toBe('tau')

    const tyranid = warlordCard({
      slug: 'old-one-eye',
      name: 'Old One Eye',
      faction: 'tyranids',
      squad: [],
    })
    builder.setWarlord(tyranid)
    expect(builder.draft.value?.warlord).toBe('old-one-eye')
    expect(builder.draft.value?.allyFaction).toBeNull()
    expect(builder.allies.value).toEqual([])
    expect(builder.needsSynapse.value).toBe(true)
  })

  it('changes a saved deck’s warlord in place, swapping the squad', () => {
    const builder = useDeckBuilder()
    builder.loadDeck(sampleDeck({ name: 'Captain Cato Sicarius', isOwner: true }))
    const scout = summary({ slug: 'scout', name: 'Scout' })
    builder.add(scout)
    // A card that will belong to the new warlord's squad.
    const ardent = summary({ slug: 'ardent-auxiliaries', name: 'Ardent Auxiliaries' })
    builder.remember([ardent])
    builder.setQuantity('ardent-auxiliaries', 2)

    const farseer = warlordCard({
      slug: 'test-farseer',
      name: 'Test Farseer',
      faction: 'eldar',
      squad: [{ slug: 'ardent-auxiliaries', quantity: 4 }],
    })
    const preview = builder.previewWarlordChange(farseer)
    expect(preview).toMatchObject({
      from: 'Captain Cato Sicarius',
      to: 'Test Farseer',
      dropsAlly: 'astra-militarum',
      dropsSynapse: false,
      removesCards: ['Ardent Auxiliaries'],
      renames: true,
    })

    builder.setWarlord(farseer, [ardent])
    const d = builder.draft.value!
    expect(d.key).toBe('abcDEF123456')
    expect(d.warlord).toBe('test-farseer')
    expect(d.name).toBe('Test Farseer')
    expect(d.allyFaction).toBeNull()
    expect(d.dirty).toBe(true)
    expect(d.cards.map((c) => c.slug)).not.toContain('ardent-auxiliaries')
    expect(d.cards.map((c) => c.slug)).toContain('scout')
    expect(builder.squad.value.map((m) => [m.slug, m.quantity])).toEqual([
      ['ardent-auxiliaries', 4],
    ])
  })

  it('keeps a deck name of its own when the warlord changes', () => {
    const builder = useDeckBuilder()
    builder.start(warlordCard(), [squadCard()])
    builder.update({ name: 'My Own Name' })
    const other = warlordCard({ slug: 'other-warlord', name: 'Other Warlord', squad: [] })
    expect(builder.previewWarlordChange(other).renames).toBe(false)
    builder.setWarlord(other)
    expect(builder.draft.value?.name).toBe('My Own Name')
  })

  it('persists the draft to localStorage and restores it after a refresh', () => {
    const builder = useDeckBuilder()
    builder.start(warlordCard(), [squadCard()])
    builder.add(summary({ slug: 'scout', name: 'Scout' }))
    builder.update({ name: 'Ultramar Vanguard' })

    const stored = JSON.parse(localStorage.getItem(BUILDER_STORAGE_KEY)!)
    expect(stored.version).toBe(1)
    expect(stored.draft.name).toBe('Ultramar Vanguard')
    expect(stored.draft.cards).toEqual([{ slug: 'scout', quantity: 1 }])
    expect(Object.keys(stored.cards).sort()).toEqual([
      'captain-cato-sicarius',
      'scout',
      'sicariuss-chosen',
    ])

    // Simulate a reload: memory cleared, storage kept.
    useState<{ draft: unknown; cards: object }>('deck-builder').value = { draft: null, cards: {} }
    useState('deck-builder-hydrated').value = false
    builder.hydrate()
    expect(builder.draft.value?.name).toBe('Ultramar Vanguard')
    expect(builder.draft.value?.dirty).toBe(true)
    expect(builder.quantity('scout')).toBe(1)
    expect(builder.warlord.value?.squad).toEqual([{ slug: 'sicariuss-chosen', quantity: 4 }])

    builder.discard()
    expect(localStorage.getItem(BUILDER_STORAGE_KEY)).toBeNull()
  })

  it('validates live with the shared rules engine', () => {
    const builder = useDeckBuilder()
    builder.start(warlordCard(), [squadCard()])
    const v = builder.validation.value!
    expect(v.valid).toBe(false)
    expect(v.errors.map((e) => e.code)).toContain('deck.too_few_cards')
    builder.update({ name: '' })
    expect(builder.validation.value!.errors.map((e) => e.code)).toContain('deck.name.empty')
  })
})
