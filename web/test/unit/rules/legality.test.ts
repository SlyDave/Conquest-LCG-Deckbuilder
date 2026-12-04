import { describe, expect, it } from 'vitest'
import { canInclude, type InclusionContext, type RulesCard } from '../../../shared/rules'
import { baseCards, card, formats, smWarlord, warlord } from './fixtures'

const byName = (slug: string) => baseCards.find((c) => c.slug === slug)!

function ctx(overrides: Partial<InclusionContext> = {}): InclusionContext {
  return { warlord: smWarlord, allyFaction: null, format: formats.apoka, ...overrides }
}

describe('canInclude: basics', () => {
  it('allows own-faction common and loyal cards up to 3 copies', () => {
    expect(canInclude(byName('sm-unit-1'), ctx())).toMatchObject({ ok: true, maxCopies: 3 })
    expect(canInclude(byName('sm-loyal'), ctx())).toMatchObject({ ok: true, maxCopies: 3 })
  })

  it('rejects tokens, warlords and signature cards', () => {
    expect(canInclude(byName('guardsman'), ctx())).toMatchObject({ ok: false, code: 'card.token' })
    expect(canInclude(smWarlord, ctx())).toMatchObject({ ok: false, code: 'card.warlord' })
    expect(canInclude(byName('sm-squad-unit'), ctx())).toMatchObject({
      ok: false,
      code: 'card.signature',
      maxCopies: 0,
    })
  })

  it('allows neutral cards of any type', () => {
    expect(canInclude(byName('neutral-unit'), ctx()).ok).toBe(true)
    expect(canInclude(byName('neutral-event'), ctx()).ok).toBe(true)
  })

  it('allows ally commons but not ally loyals', () => {
    const allied = ctx({ allyFaction: 'astra-militarum' })
    expect(canInclude(byName('am-common'), allied).ok).toBe(true)
    expect(canInclude(byName('am-loyal'), allied)).toMatchObject({
      ok: false,
      code: 'card.loyal_other_faction',
    })
  })

  it('rejects cards from factions that are neither main nor ally', () => {
    expect(canInclude(byName('am-common'), ctx())).toMatchObject({
      ok: false,
      code: 'card.faction_not_allowed',
    })
    expect(canInclude(byName('chaos-common'), ctx({ allyFaction: 'astra-militarum' })).ok).toBe(
      false,
    )
  })

  it('ignores an ally the warlord may not choose', () => {
    expect(canInclude(byName('chaos-common'), ctx({ allyFaction: 'chaos' })).ok).toBe(false)
  })

  it('caps pledges at one copy and applies normal faction rules to them (decision 5)', () => {
    expect(canInclude(byName('sm-pledge'), ctx())).toMatchObject({ ok: true, maxCopies: 1 })
    expect(canInclude(byName('am-pledge'), ctx({ allyFaction: 'astra-militarum' })).ok).toBe(true)
    expect(canInclude(byName('am-pledge'), ctx()).ok).toBe(false)
    expect(canInclude(byName('tyranid-pledge'), ctx()).ok).toBe(false)
  })
})

describe('canInclude: formats and bans', () => {
  it('rejects Apoka cards in the FFG format', () => {
    expect(canInclude(byName('apoka-sm-unit'), ctx({ format: formats.ffg }))).toMatchObject({
      ok: false,
      code: 'card.not_in_format',
    })
    expect(canInclude(byName('apoka-sm-unit'), ctx()).ok).toBe(true)
  })

  it('warns, but allows, banned cards in Apoka (decision 18)', () => {
    const result = canInclude(byName('banned-sm-event'), ctx())
    expect(result.ok).toBe(true)
    expect(result.warnings).toEqual([expect.objectContaining({ code: 'card.banned' })])
  })

  it('ignores bans in FFG and Anything Goes', () => {
    expect(canInclude(byName('banned-sm-event'), ctx({ format: formats.ffg })).warnings).toEqual([])
    expect(
      canInclude(byName('banned-sm-event'), ctx({ format: formats['anything-goes'] })).warnings,
    ).toEqual([])
  })

  it('blocks banned cards when a format sets banMode to error', () => {
    const strict = { ...formats.apoka, banMode: 'error' as const }
    expect(canInclude(byName('banned-sm-event'), ctx({ format: strict }))).toMatchObject({
      ok: false,
      code: 'card.banned',
    })
  })
})

describe('canInclude: faction exceptions', () => {
  const tyranid = warlord('nid-warlord', 'tyranids')
  const necron = warlord('necron-warlord', 'necrons')

  it('Tyranids: neutral non-units only', () => {
    expect(canInclude(byName('neutral-event'), ctx({ warlord: tyranid })).ok).toBe(true)
    expect(canInclude(byName('neutral-unit'), ctx({ warlord: tyranid }))).toMatchObject({
      ok: false,
      code: 'card.neutral_unit_not_allowed',
    })
  })

  it('Tyranids: synapses at one copy', () => {
    const synapse = card('a-synapse', { faction: 'tyranids', loyalty: 'loyal', type: 'synapse' })
    expect(canInclude(synapse, ctx({ warlord: tyranid }))).toMatchObject({
      ok: true,
      maxCopies: 1,
    })
    expect(canInclude(synapse, ctx()).ok).toBe(false)
  })

  it('Necrons: common army units from the wheel, any neutral, no Tyranids', () => {
    const n = ctx({ warlord: necron })
    expect(canInclude(byName('am-common'), n).ok).toBe(true)
    expect(canInclude(byName('am-loyal'), n).ok).toBe(false)
    expect(canInclude(card('sm-event', { type: 'event' }), n).ok).toBe(false)
    expect(canInclude(byName('neutral-unit'), n).ok).toBe(true)
    expect(canInclude(card('nid-unit', { faction: 'tyranids' }), n).ok).toBe(false)
  })
})

describe('canInclude: warlord exceptions', () => {
  it('Commander Starblaze: Astra Militarum commons only', () => {
    const starblaze = warlord('commander-starblaze', 'tau')
    expect(
      canInclude(byName('am-common'), ctx({ warlord: starblaze, allyFaction: 'astra-militarum' }))
        .ok,
    ).toBe(true)
    expect(
      canInclude(byName('sm-unit-1'), ctx({ warlord: starblaze, allyFaction: 'space-marines' })).ok,
    ).toBe(false)
  })

  it('Gorzod: common Vehicle army units from SM and AM only', () => {
    const gorzod = warlord('gorzod', 'orks')
    const g = ctx({ warlord: gorzod })
    expect(canInclude(card('sm-tank', { traits: ['Vehicle', 'Tank'] }), g).ok).toBe(true)
    expect(canInclude(card('sm-foot', { traits: ['Soldier'] }), g)).toMatchObject({
      ok: false,
      code: 'card.faction_not_allowed',
    })
    expect(
      canInclude(card('sm-vehicle-support', { type: 'support', traits: ['Vehicle'] }), g).ok,
    ).toBe(false)
    expect(canInclude(card('loyal-tank', { loyalty: 'loyal', traits: ['Vehicle'] }), g).ok).toBe(
      false,
    )
    expect(canInclude(card('tau-tank', { faction: 'tau', traits: ['Vehicle'] }), g).ok).toBe(false)
    expect(canInclude(byName('chaos-common'), { ...g, allyFaction: 'chaos' }).ok).toBe(false)
  })

  it('Kariaq Dreadking: one copy of every event, wheel events only, no pledge', () => {
    const kariaq = warlord('kariaq-dreadking', 'dark-eldar')
    const k = ctx({ warlord: kariaq })
    const ownEvent = card('de-event', { faction: 'dark-eldar', type: 'event' })
    const ownUnit = card('de-unit', { faction: 'dark-eldar' })
    expect(canInclude(ownEvent, k)).toMatchObject({ ok: true, maxCopies: 1 })
    expect(canInclude(byName('neutral-event'), k)).toMatchObject({ ok: true, maxCopies: 1 })
    expect(canInclude(ownUnit, k)).toMatchObject({ ok: true, maxCopies: 3 })
    expect(
      canInclude(card('sm-loyal-event', { loyalty: 'loyal', type: 'event' }), k),
    ).toMatchObject({ ok: true, maxCopies: 1 })
    expect(canInclude(card('nid-event', { faction: 'tyranids', type: 'event' }), k).ok).toBe(false)
    expect(canInclude(card('necron-event', { faction: 'necrons', type: 'event' }), k).ok).toBe(
      false,
    )
    expect(canInclude(byName('sm-unit-1'), k).ok).toBe(false)
    const pledge = card('de-pledge', {
      faction: 'dark-eldar',
      type: 'support',
      isPledge: true,
      deckLimit: 1,
    })
    expect(canInclude(pledge, k)).toMatchObject({
      ok: false,
      code: 'pledge.not_allowed_for_warlord',
    })
  })

  it('Yvraine: no Chaos Elite units', () => {
    const yvraine = warlord('yvraine', 'dark-eldar')
    const y = ctx({ warlord: yvraine, allyFaction: 'chaos' })
    expect(
      canInclude(card('chaos-elite', { faction: 'chaos', traits: ['Daemon', 'Elite'] }), y),
    ).toMatchObject({ ok: false, code: 'card.forbidden_by_warlord' })
    expect(canInclude(byName('chaos-common'), y).ok).toBe(true)
  })
})

describe('canInclude: Holy Crusade (decision 15)', () => {
  const am = warlord('am-warlord', 'astra-militarum')
  const holyCrusade: RulesCard = card('holy-crusade', {
    faction: 'astra-militarum',
    loyalty: 'loyal',
    type: 'support',
    isPledge: true,
    deckLimit: 1,
    traits: ['Pledge'],
  })
  const h = ctx({ warlord: am, pledge: holyCrusade })

  it('requires the Ecclesiarchy trait on every other card', () => {
    expect(
      canInclude(card('sister', { faction: 'astra-militarum', traits: ['Ecclesiarchy'] }), h),
    ).toMatchObject({ ok: true })
    expect(canInclude(byName('am-common'), h)).toMatchObject({
      ok: false,
      code: 'card.required_trait_missing',
    })
  })

  it('does not apply the requirement to the pledge itself', () => {
    expect(canInclude(holyCrusade, h).ok).toBe(true)
  })
})
