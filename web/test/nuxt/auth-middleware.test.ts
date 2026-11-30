import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { RouteLocationNormalized } from 'vue-router'
import authMiddleware from '~/middleware/auth'

const { navigateToMock } = vi.hoisted(() => ({ navigateToMock: vi.fn((to: unknown) => to) }))
mockNuxtImport('navigateTo', () => navigateToMock)

let meResponse: { user: unknown } = { user: null }
registerEndpoint('/api/v1/auth/me', () => meResponse)

const route = (fullPath: string) =>
  ({ fullPath, path: fullPath.split('?')[0], query: {} }) as unknown as RouteLocationNormalized

const USER = {
  id: '01a22c00-0000-7000-8000-000000000001',
  username: 'ultramarine',
  role: 'user' as const,
}

describe('auth middleware', () => {
  beforeEach(() => {
    navigateToMock.mockClear()
    useState('session-user').value = null
    useState('session-user-loaded').value = false
  })

  it('sends signed-out visitors to sign in, remembering where they were going', async () => {
    meResponse = { user: null }
    const result = await authMiddleware(route('/account?tab=avatar'), route('/'))
    expect(navigateToMock).toHaveBeenCalledWith({
      path: '/sign-in',
      query: { redirect: '/account?tab=avatar' },
    })
    expect(result).toEqual({ path: '/sign-in', query: { redirect: '/account?tab=avatar' } })
  })

  it('lets signed-in users through after checking the session', async () => {
    meResponse = { user: USER }
    const result = await authMiddleware(route('/account'), route('/'))
    expect(result).toBeUndefined()
    expect(navigateToMock).not.toHaveBeenCalled()
    expect(useUser().user.value?.username).toBe('ultramarine')
  })

  it('uses the session already loaded without refetching', async () => {
    meResponse = { user: null }
    useState('session-user').value = USER
    useState('session-user-loaded').value = true
    expect(await authMiddleware(route('/account'), route('/'))).toBeUndefined()
  })
})
