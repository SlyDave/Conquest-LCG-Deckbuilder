import { afterEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { readBody, setResponseStatus } from 'h3'
import AppHeader from '~/components/AppHeader.vue'
import PasswordForm from '~/components/auth/PasswordForm.vue'
import RatingWidget from '~/components/comments/RatingWidget.vue'
import RulingsPage from '~/pages/rulings.vue'

const USER = {
  id: '01a22c00-0000-7000-8000-000000000001',
  username: 'Gaunt',
  role: 'user' as const,
  displayName: 'Colonel Gaunt',
  avatar: '/uploads/avatars/01a22c00-0000-7000-8000-000000000001.webp',
}

async function settle() {
  await flushPromises()
  await new Promise((r) => setTimeout(r, 20))
  await flushPromises()
}

let passwordCalls: unknown[] = []
registerEndpoint('/api/v1/auth/password', {
  method: 'POST',
  handler: async (event) => {
    const body = (await readBody(event)) as { currentPassword: string }
    passwordCalls.push(body)
    if (body.currentPassword !== 'the-old-password') {
      setResponseStatus(event, 400)
      return {
        type: 'urn:conquest:problem:validation-failed',
        title: 'Invalid request',
        status: 400,
        detail: 'The current password is not correct.',
        errors: [
          {
            location: 'body',
            path: 'currentPassword',
            message: 'That is not your current password.',
            code: 'incorrect',
          },
        ],
      }
    }
    setResponseStatus(event, 204)
    return null
  },
})
registerEndpoint('/api/v1/cards/backlash/rating', () => ({
  rating: { average: 4, count: 3 },
  mine: 5,
}))
registerEndpoint('/api/v1/rulings', () => ({
  items: [
    {
      kind: 'card',
      slug: 'backlash',
      name: 'Backlash',
      faction: 'eldar',
      type: 'event',
      faqCount: 2,
      clarificationCount: 0,
    },
    {
      kind: 'planet',
      slug: 'carnath',
      name: 'Carnath',
      faction: null,
      type: null,
      faqCount: 1,
      clarificationCount: 1,
    },
  ],
  totals: { faqs: 3, clarifications: 1 },
}))

afterEach(() => {
  useUser().setUser(null)
  passwordCalls = []
})

describe('the account header', () => {
  it('shows the display name and avatar from the session user', async () => {
    useUser().setUser(USER)
    const wrapper = await mountSuspended(AppHeader)
    const menu = wrapper.get('[data-testid="user-menu"]')
    expect(menu.text()).toContain('Colonel Gaunt')
    expect(menu.find('img').attributes('src')).toContain(USER.avatar)
  })
})

describe('change password form', () => {
  it('checks the new password before calling the API', async () => {
    const wrapper = await mountSuspended(PasswordForm)
    await wrapper.get('input[autocomplete="current-password"]').setValue('the-old-password')
    const fresh = wrapper.findAll('input[autocomplete="new-password"]')
    await fresh[0]!.setValue('a new passphrase')
    await fresh[1]!.setValue('a different one')
    await wrapper.get('form').trigger('submit')
    await settle()
    expect(wrapper.text()).toContain('The passwords do not match')
    expect(passwordCalls).toEqual([])
  })

  it('shows the server’s field error for a wrong current password', async () => {
    const wrapper = await mountSuspended(PasswordForm)
    await wrapper.get('input[autocomplete="current-password"]').setValue('a wrong guess')
    for (const input of wrapper.findAll('input[autocomplete="new-password"]')) {
      await input.setValue('a new passphrase')
    }
    await wrapper.get('form').trigger('submit')
    await settle()
    expect(passwordCalls).toHaveLength(1)
    expect(wrapper.text()).toContain('That is not your current password.')
  })

  it('sends the change and clears the fields', async () => {
    const wrapper = await mountSuspended(PasswordForm)
    const current = wrapper.get('input[autocomplete="current-password"]')
    await current.setValue('the-old-password')
    for (const input of wrapper.findAll('input[autocomplete="new-password"]')) {
      await input.setValue('a new passphrase')
    }
    await wrapper.get('form').trigger('submit')
    await settle()
    expect(passwordCalls).toEqual([
      { currentPassword: 'the-old-password', newPassword: 'a new passphrase' },
    ])
    expect((current.element as HTMLInputElement).value).toBe('')
  })
})

describe('rating widget', () => {
  it('loads your own rating for a signed-in user', async () => {
    useUser().setUser(USER)
    const wrapper = await mountSuspended(RatingWidget, {
      props: { slug: 'backlash', rating: { average: 4, count: 3 } },
    })
    await settle()
    expect(wrapper.text()).toContain('Your rating: 5/5')
    expect(wrapper.find('[aria-label="5 stars"]').attributes('aria-checked')).toBe('true')
  })

  it('asks a visitor to sign in instead', async () => {
    const wrapper = await mountSuspended(RatingWidget, {
      props: { slug: 'backlash', rating: { average: 4, count: 3 } },
    })
    await settle()
    expect(wrapper.text()).toContain('Sign in to rate this card.')
  })
})

describe('rulings index page', () => {
  it('lists cards and planets with counts, linking to their rulings', async () => {
    const wrapper = await mountSuspended(RulingsPage, { route: '/rulings' })
    const list = wrapper.get('[data-testid="rulings-list"]')
    const links = list.findAll('a').map((a) => a.attributes('href'))
    expect(links).toEqual(['/cards/backlash#rulings', '/planets/carnath#rulings'])
    expect(list.text()).toContain('2 FAQs')
    expect(list.text()).toContain('1 clarification')
    expect(wrapper.text()).toContain('3 FAQ entries and 1 clarification in all')

    await wrapper.get('[data-testid="kind-planet"]').trigger('click')
    expect(wrapper.get('[data-testid="rulings-list"]').findAll('a')).toHaveLength(1)
    await wrapper.get('[data-testid="kind-all"]').trigger('click')
    await wrapper.get('input[type="search"]').setValue('back')
    expect(wrapper.get('[data-testid="rulings-list"]').text()).toContain('Backlash')
    expect(wrapper.get('[data-testid="rulings-list"]').text()).not.toContain('Carnath')
  })
})
