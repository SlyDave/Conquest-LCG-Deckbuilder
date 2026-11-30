import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { setResponseHeader, setResponseStatus } from 'h3'
import SignInForm from '~/components/auth/SignInForm.vue'
import RegisterForm from '~/components/auth/RegisterForm.vue'

type Reply = { status: number; body: unknown; headers?: Record<string, string> }
let loginReply: Reply = { status: 200, body: {} }
let registerReply: Reply = { status: 201, body: {} }

function respond(reply: () => Reply) {
  return (event: Parameters<typeof setResponseStatus>[0]) => {
    const r = reply()
    setResponseStatus(event, r.status)
    for (const [k, v] of Object.entries(r.headers ?? {})) setResponseHeader(event, k, v)
    return r.body
  }
}
registerEndpoint('/api/v1/auth/login', { method: 'POST', handler: respond(() => loginReply) })
registerEndpoint('/api/v1/auth/register', {
  method: 'POST',
  handler: respond(() => registerReply),
})

const USER = { id: '01a22c00-0000-7000-8000-000000000001', username: 'Gaunt', role: 'user' }

async function settle() {
  await flushPromises()
  await new Promise((r) => setTimeout(r, 20))
  await flushPromises()
}

describe('sign-in form', () => {
  it('validates required fields before calling the API', async () => {
    const wrapper = await mountSuspended(SignInForm)
    await wrapper.get('form').trigger('submit')
    await settle()
    expect(wrapper.text()).toContain('Enter your username')
    expect(wrapper.text()).toContain('Enter your password')
    expect(wrapper.emitted('signed-in')).toBeUndefined()
  })

  it('emits the user on success', async () => {
    loginReply = { status: 200, body: { user: USER } }
    const wrapper = await mountSuspended(SignInForm)
    await wrapper.get('input[autocomplete="username"]').setValue('Gaunt')
    await wrapper.get('input[autocomplete="current-password"]').setValue('ghosts-of-tanith')
    await wrapper.get('form').trigger('submit')
    await settle()
    expect(wrapper.emitted('signed-in')?.[0]).toEqual([USER])
  })

  it('shows the server’s message for bad credentials and clears the password', async () => {
    loginReply = {
      status: 401,
      body: {
        type: 'urn:conquest:problem:invalid-credentials',
        title: 'Sign-in failed',
        status: 401,
        detail: 'The username or password is incorrect.',
        errors: [],
      },
    }
    const wrapper = await mountSuspended(SignInForm)
    await wrapper.get('input[autocomplete="username"]').setValue('Gaunt')
    const password = wrapper.get('input[autocomplete="current-password"]')
    await password.setValue('wrong-password')
    await wrapper.get('form').trigger('submit')
    await settle()
    const alert = wrapper.get('[data-testid="form-problem"]')
    expect(alert.text()).toContain('The username or password is incorrect.')
    expect((password.element as HTMLInputElement).value).toBe('')
  })

  it('explains rate limiting using Retry-After', async () => {
    loginReply = {
      status: 429,
      headers: { 'retry-after': '90' },
      body: {
        type: 'urn:conquest:problem:rate-limited',
        title: 'Too Many Requests',
        status: 429,
        detail: 'Too many attempts. Please wait a while and try again.',
        errors: [],
      },
    }
    const wrapper = await mountSuspended(SignInForm)
    await wrapper.get('input[autocomplete="username"]').setValue('Gaunt')
    await wrapper.get('input[autocomplete="current-password"]').setValue('ghosts-of-tanith')
    await wrapper.get('form').trigger('submit')
    await settle()
    expect(wrapper.get('[data-testid="form-problem"]').text()).toContain(
      'Please wait 2 minutes and try again.',
    )
  })
})

describe('register form', () => {
  it('applies the API’s username and password rules', async () => {
    const wrapper = await mountSuspended(RegisterForm)
    await wrapper.get('input[autocomplete="username"]').setValue('a!')
    const [password, confirm] = wrapper.findAll('input[autocomplete="new-password"]')
    await password!.setValue('short')
    await confirm!.setValue('different')
    await wrapper.get('form').trigger('submit')
    await settle()
    expect(wrapper.text()).toContain('Usernames are at least 3 characters')
    expect(wrapper.text()).toContain('Passwords are at least 10 characters')
    expect(wrapper.text()).toContain('The passwords do not match')
  })

  it('shows field errors returned by the server on the field', async () => {
    registerReply = {
      status: 409,
      body: {
        type: 'urn:conquest:problem:username-taken',
        title: 'Conflict',
        status: 409,
        detail: 'That username is already taken.',
        errors: [
          {
            location: 'body',
            path: 'username',
            message: 'That username is already taken.',
            code: 'taken',
          },
        ],
      },
    }
    const wrapper = await mountSuspended(RegisterForm)
    await wrapper.get('input[autocomplete="username"]').setValue('Gaunt')
    for (const input of wrapper.findAll('input[autocomplete="new-password"]')) {
      await input.setValue('ghosts-of-tanith')
    }
    await wrapper.get('form').trigger('submit')
    await settle()
    expect(wrapper.text()).toContain('That username is already taken.')
    expect(wrapper.find('[data-testid="form-problem"]').exists()).toBe(false)
    expect(wrapper.emitted('registered')).toBeUndefined()
  })
})
