import { z } from 'zod'
import { UserRole } from './common'
import { defineContract } from './contract'
import { component } from './registry'

export const USERNAME_PATTERN = /^[A-Za-z0-9_-]+$/

export const Username = z
  .string()
  .trim()
  .min(3, 'Usernames are at least 3 characters')
  .max(24, 'Usernames are at most 24 characters')
  .regex(USERNAME_PATTERN, 'Use only letters, digits, underscores and hyphens')

export const Password = z
  .string()
  .min(10, 'Passwords are at least 10 characters')
  .max(256, 'Passwords are at most 256 characters')

/** The signed-in user, as stored in the session cookie. */
export const SessionUser = component(
  'SessionUser',
  z.object({ id: z.uuid(), username: z.string(), role: UserRole }),
)
export type SessionUser = z.infer<typeof SessionUser>

/**
 * The signed-in user as the API reports it: the session's identity plus the profile details
 * a header shows. Read from the database on each request, so profile changes show at once.
 */
export const AuthUser = component(
  'AuthUser',
  SessionUser.extend({
    displayName: z.string().nullable(),
    avatar: z.string().nullable().describe('Avatar URL (256×256 WebP), or null'),
  }),
)
export type AuthUser = z.infer<typeof AuthUser>

const UserEnvelope = component('UserEnvelope', z.object({ user: AuthUser }))

export const RegisterBody = component(
  'RegisterBody',
  z.object({ username: Username, password: Password }),
)
export const LoginBody = component(
  'LoginBody',
  // Login accepts anything that could be a credential, so a bad one reads as a failed login.
  z.object({ username: z.string().trim().min(1).max(64), password: z.string().min(1).max(256) }),
)

export const register = defineContract({
  method: 'POST',
  path: '/api/v1/auth/register',
  operationId: 'register',
  summary: 'Create an account',
  description:
    'Creates an account with a username and password and signs it in (sets the session cookie). Usernames are unique regardless of case.',
  tags: ['Auth'],
  body: RegisterBody,
  status: 201,
  response: UserEnvelope,
  problems: [409, 429],
})

export const login = defineContract({
  method: 'POST',
  path: '/api/v1/auth/login',
  operationId: 'login',
  summary: 'Sign in',
  description: 'Signs in with a username (any case) and password and sets the session cookie.',
  tags: ['Auth'],
  body: LoginBody,
  response: UserEnvelope,
  problems: [401, 429],
})

export const logout = defineContract({
  method: 'POST',
  path: '/api/v1/auth/logout',
  operationId: 'logout',
  summary: 'Sign out',
  description: 'Clears the session cookie. Succeeds whether or not anyone was signed in.',
  tags: ['Auth'],
  status: 204,
})

export const me = defineContract({
  method: 'GET',
  path: '/api/v1/auth/me',
  operationId: 'getCurrentUser',
  summary: 'Get the signed-in user',
  description: '`user` is null when nobody is signed in.',
  tags: ['Auth'],
  response: component('CurrentUser', z.object({ user: AuthUser.nullable() })),
})

export const ChangePasswordBody = component(
  'ChangePasswordBody',
  z.object({
    currentPassword: z.string().min(1, 'Enter your current password').max(256),
    newPassword: Password,
  }),
)

export const changePassword = defineContract({
  method: 'POST',
  path: '/api/v1/auth/password',
  operationId: 'changePassword',
  summary: 'Change your password',
  description:
    'Needs the current password. On success the session is rotated (a fresh cookie is set). Rate-limited like sign-in.',
  tags: ['Auth'],
  auth: 'user',
  body: ChangePasswordBody,
  status: 204,
  problems: [401, 409, 429],
})
