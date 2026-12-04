import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import RulesText from '~/components/RulesText.vue'
import { parseRulesText, rulesTextToPlain } from '~/utils/rules-text'
import { withApp } from './with-app'
import { UTooltip } from '#components'

describe('parseRulesText', () => {
  it('splits lines and bolds trigger labels at the start of each line', () => {
    const lines = parseRulesText(
      'No Attachments.\nForced Reaction: After this unit is declared as a defender, gain 1 RESOURCE.\nCombat Action: Exhaust it.',
    )
    expect(lines).toHaveLength(3)
    expect(lines[0]).toEqual([{ kind: 'text', text: 'No Attachments.' }])
    expect(lines[1]![0]).toEqual({ kind: 'trigger', text: 'Forced Reaction:' })
    expect(lines[1]).toContainEqual({ kind: 'symbol', symbol: 'resource', text: 'resource' })
    expect(lines[2]![0]).toEqual({ kind: 'trigger', text: 'Combat Action:' })
  })

  it('recognises every trigger form, including planet abilities and quoted gained abilities', () => {
    for (const label of [
      'Reaction',
      'Action',
      'Interrupt',
      'Forced Interrupt',
      'Deploy Action',
      'Command Action',
      'Headquarters Action',
      'Combat Reaction',
      'Deploy Reaction',
      'Battle',
      'Forced Battle',
      'Commit',
      'While captured',
    ]) {
      expect(parseRulesText(`${label}: Do it.`)[0]![0], label).toEqual({
        kind: 'trigger',
        text: `${label}:`,
      })
    }
    const quoted = parseRulesText('It gains “Reaction: After it moves, draw a card.”')[0]!
    expect(quoted).toContainEqual({ kind: 'trigger', text: 'Reaction:' })
    // A trigger word in the middle of a sentence is not a label.
    expect(parseRulesText('Cancel that Action: then draw.')[0]).toEqual([
      { kind: 'text', text: 'Cancel that Action: then draw.' },
    ])
  })

  it('turns stat abbreviations into stat segments and ignores other capitals', () => {
    const [line] = parseRulesText('Attached unit gets +1 ATK and +2 HP. HIVE MIND units too.')
    expect(line).toContainEqual({ kind: 'stat', text: 'ATK', label: 'attack' })
    expect(line).toContainEqual({ kind: 'stat', text: 'HP', label: 'hit points' })
    expect(line!.at(-1)).toEqual({ kind: 'text', text: '. HIVE MIND units too.' })
    expect(parseRulesText('Gain 2 FAITH at a STRONGPOINT planet.')[0]).toEqual([
      { kind: 'text', text: 'Gain 2 ' },
      { kind: 'symbol', symbol: 'faith', text: 'faith' },
      { kind: 'text', text: ' at a ' },
      { kind: 'symbol', symbol: 'strongpoint', text: 'strongpoint' },
      { kind: 'text', text: ' planet.' },
    ])
  })

  it('handles empty text and CRLF, and flattens to plain text', () => {
    expect(parseRulesText(null)).toEqual([])
    expect(parseRulesText('A\r\n\r\nB')).toHaveLength(2)
    expect(rulesTextToPlain('Reaction: Gain 1 RESOURCE.\nAction: Draw.')).toBe(
      'Reaction: Gain 1 resource. Action: Draw.',
    )
  })
})

describe('<RulesText>', () => {
  it('renders paragraphs, bold triggers and labelled symbols without injecting markup', async () => {
    const wrapper = await mountSuspended(
      withApp(RulesText, {
        text: 'Reaction: After this unit enters play, gain 1 RESOURCE.\nDeploy Action: <b>x</b> +1 ATK.',
      }),
    )
    const paragraphs = wrapper.findAll('p')
    expect(paragraphs).toHaveLength(2)
    expect(paragraphs[0]!.get('strong').text()).toBe('Reaction:')
    expect(paragraphs[1]!.get('strong').text()).toBe('Deploy Action:')
    expect(wrapper.get('svg[data-symbol="resource"]').attributes('aria-label')).toBe('resource')
    expect(wrapper.get('abbr').attributes('title')).toBe('attack')
    expect(wrapper.find('b').exists()).toBe(false)
    expect(paragraphs[1]!.text()).toContain('<b>x</b>')
  })

  it('bolds printed keywords and explains them with the card’s value', async () => {
    const wrapper = await mountSuspended(
      withApp(RulesText, { text: 'Sweep (2). Armorbane.\nIt attacks in the ranged skirmish.' }),
    )
    const keywords = wrapper.findAll('.rules-keyword')
    expect(keywords.map((k) => k.text())).toEqual(['Sweep (2)', 'Armorbane'])
    // Each is a keyboard stop carrying its explanation for screen readers and the tooltip.
    const sweep = wrapper.get('[data-keyword="sweep"]')
    expect(sweep.attributes('tabindex')).toBe('0')
    expect(sweep.get('.sr-only').text()).toContain('Sweep (2): ')
    const tips = wrapper.findAllComponents(UTooltip).map((t) => t.props('text'))
    expect(tips[0]).toMatch(/^Sweep \(2\): .*\(Apoka keyword\.\)$/)
    expect(tips[1]).toMatch(/^Armorbane: .*shield/)
    // "ranged skirmish" is a game term, not the keyword.
    expect(wrapper.findAll('p')[1]!.find('.rules-keyword').exists()).toBe(false)
  })
})
