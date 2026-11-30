import { z } from 'zod'
import { Faction, Timestamp } from './common'
import { defineContract } from './contract'
import { DeckSummary } from './decks'
import { component } from './registry'

export const BIO_MAX = 500
export const DISPLAY_NAME_MAX = 50
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024
export const AVATAR_MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const

export const ProfileStats = component(
  'ProfileStats',
  z.object({
    factions: z
      .array(z.object({ faction: Faction, count: z.number().int() }))
      .describe('Decks per warlord faction, most first'),
    topWarlords: z
      .array(z.object({ slug: z.string(), name: z.string(), count: z.number().int() }))
      .max(3)
      .describe('The three most-used warlords'),
    latestDeck: DeckSummary.nullable().describe('The most recently published deck'),
  }),
  'Over published decks, or over every deck on your own profile.',
)

export const PublicProfile = component(
  'PublicProfile',
  z.object({
    username: z.string(),
    displayName: z.string().nullable(),
    avatar: z.string().nullable().describe('Avatar URL (256×256 WebP), or null'),
    bio: z.string().nullable(),
    createdAt: Timestamp,
    publishedDeckCount: z.number().int(),
    stats: ProfileStats,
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

export const UpdateProfileBody = component(
  'UpdateProfileBody',
  z
    .object({
      displayName: z
        .string()
        .trim()
        .max(DISPLAY_NAME_MAX)
        .nullable()
        .transform((v) => (v ? v : null)),
      bio: z
        .string()
        .trim()
        .max(BIO_MAX, `Bios are at most ${BIO_MAX} characters`)
        .nullable()
        .transform((v) => (v ? v : null)),
    })
    .partial(),
  'Only the fields sent change; an empty string clears a field.',
)

export const updateMe = defineContract({
  method: 'PATCH',
  path: '/api/v1/me',
  operationId: 'updateProfile',
  summary: 'Update your profile',
  tags: ['Users'],
  auth: 'user',
  body: UpdateProfileBody,
  response: PublicProfile,
  problems: [401],
})

export const uploadAvatar = defineContract({
  method: 'POST',
  path: '/api/v1/me/avatar',
  operationId: 'uploadAvatar',
  summary: 'Upload an avatar',
  description:
    'A `multipart/form-data` body with one `file` part: PNG, JPEG or WebP, at most 2 MB. The image is re-encoded to a 256×256 WebP.',
  tags: ['Users'],
  auth: 'user',
  upload: { field: 'file', mediaTypes: [...AVATAR_MEDIA_TYPES], maxBytes: AVATAR_MAX_BYTES },
  response: component('AvatarResult', z.object({ avatar: z.string().describe('The new URL') })),
  problems: [401, 413, 415, 429],
})

export const deleteAvatar = defineContract({
  method: 'DELETE',
  path: '/api/v1/me/avatar',
  operationId: 'deleteAvatar',
  summary: 'Remove your avatar',
  tags: ['Users'],
  auth: 'user',
  status: 204,
  problems: [401],
})
