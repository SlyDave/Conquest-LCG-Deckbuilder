import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import FactionChip from '~/components/FactionChip.vue'
import { FACTIONS, FACTION_SLUGS } from '~/utils/factions'

describe('FactionChip', () => {
  it.each(FACTION_SLUGS)('renders %s with its name and colour', async (slug) => {
    const wrapper = await mountSuspended(FactionChip, { props: { faction: slug } })
    expect(wrapper.text()).toBe(FACTIONS[slug].name)
    expect(wrapper.attributes('data-faction')).toBe(slug)
    expect(wrapper.attributes('style')).toContain(`--faction: var(--color-faction-${slug})`)
    // The glyph is decorative when the name is visible.
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
  })

  it('labels the glyph when only the icon is shown', async () => {
    const wrapper = await mountSuspended(FactionChip, { props: { faction: 'tau', iconOnly: true } })
    expect(wrapper.text()).toBe('')
    expect(wrapper.get('svg').attributes('aria-label')).toBe('Tau')
    expect(wrapper.attributes('title')).toBe('Tau')
  })
})
