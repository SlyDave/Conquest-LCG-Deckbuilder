import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import IndexPage from '~/pages/index.vue'

registerEndpoint('/api/health', () => ({ status: 'ok' }))

describe('index page', () => {
  it('renders the title and server status', async () => {
    const wrapper = await mountSuspended(IndexPage)
    expect(wrapper.text()).toContain('Conquest Deckbuilder')
    expect(wrapper.text()).toContain('ok')
  })
})
