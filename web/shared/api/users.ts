import { z } from 'zod'
import { Timestamp } from './common'
import { defineContract } from './contract'
import { component } from './registry'

export const PublicProfile = component(
  'PublicProfile',
  z.object({
    username: z.string(),
    displayName: z.string().nullable(),
    avatar: z.string().nullable(),
    bio: z.string().nullable(),
    createdAt: Timestamp,
    publishedDeckCount: z.number().int(),
  }),
)
export type PublicProfile = z.infer<typeof PublicProfile>

export const getUser = defineContract({
  method: 'GET',
  path: '/api/v1/users/{username}',
  operationId: 'getUser',
  summary: 'Get a public profile',
  description: 'Usernames match regardless of case.',
  tags: ['Users'],
  params: z.object({ username: z.string().min(1).max(64) }),
  response: PublicProfile,
  problems: [404],
})
