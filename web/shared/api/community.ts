import { z } from 'zod'
import { CardSummary, Rating } from './cards'
import { Timestamp, pagination, paginated } from './common'
import { defineContract } from './contract'
import { DeckKeyParams } from './decks'
import { component } from './registry'
import { COMMENT_BODY_MAX } from './limits'

export { COMMENT_BODY_MAX }

export const CommentBody = z
  .string()
  .trim()
  .min(1, 'Write something first')
  .max(COMMENT_BODY_MAX, `Comments are at most ${COMMENT_BODY_MAX} characters`)
  .describe('Markdown, stored raw: clients must sanitise when rendering')

export const CommentAuthor = component(
  'CommentAuthor',
  z.object({
    username: z.string(),
    displayName: z.string().nullable(),
    avatar: z.string().nullable(),
  }),
)

export const CommentTarget = component(
  'CommentTarget',
  z.object({
    kind: z.enum(['card', 'deck']),
    key: z.string().describe('Card slug or deck key'),
    name: z.string(),
  }),
)

export const Comment = component(
  'Comment',
  z.object({
    id: z.uuid(),
    target: CommentTarget,
    author: CommentAuthor.nullable().describe('Null once deleted'),
    body: z.string().nullable().describe('Markdown; null once deleted'),
    createdAt: Timestamp,
    editedAt: Timestamp.nullable(),
    deleted: z.boolean(),
  }),
  'A comment (or review) on a card or deck. Deleted comments keep their place, without content.',
)
export type Comment = z.infer<typeof Comment>

export const CommentPage = component('CommentPage', paginated(Comment))

export const CommentInput = component('CommentInput', z.object({ body: CommentBody }))

const pageQuery = z.object({ ...pagination, pageSize: pagination.pageSize.default(20) })
const CardSlugParams = z.object({ slug: z.string().min(1).max(200).describe('Card slug') })
const CommentIdParams = z.object({ id: z.uuid() })

export const listCardComments = defineContract({
  method: 'GET',
  path: '/api/v1/cards/{slug}/comments',
  operationId: 'listCardComments',
  summary: 'List comments on a card',
  description: 'Oldest first.',
  tags: ['Community'],
  params: CardSlugParams,
  query: pageQuery,
  response: CommentPage,
  problems: [404],
})

export const createCardComment = defineContract({
  method: 'POST',
  path: '/api/v1/cards/{slug}/comments',
  operationId: 'createCardComment',
  summary: 'Comment on a card',
  tags: ['Community'],
  auth: 'user',
  params: CardSlugParams,
  body: CommentInput,
  status: 201,
  response: Comment,
  problems: [401, 404, 429],
})

export const listDeckComments = defineContract({
  method: 'GET',
  path: '/api/v1/decks/{key}/comments',
  operationId: 'listDeckComments',
  summary: 'List comments on a deck',
  description: 'Oldest first. Anyone who can see the deck can read them.',
  tags: ['Community'],
  params: DeckKeyParams,
  query: pageQuery,
  response: CommentPage,
  problems: [404],
})

export const createDeckComment = defineContract({
  method: 'POST',
  path: '/api/v1/decks/{key}/comments',
  operationId: 'createDeckComment',
  summary: 'Comment on a deck',
  description: 'On published decks, or by the deck’s owner.',
  tags: ['Community'],
  auth: 'user',
  params: DeckKeyParams,
  body: CommentInput,
  status: 201,
  response: Comment,
  problems: [401, 403, 404, 429],
})

export const updateComment = defineContract({
  method: 'PATCH',
  path: '/api/v1/comments/{id}',
  operationId: 'updateComment',
  summary: 'Edit a comment',
  description: 'The author only.',
  tags: ['Community'],
  auth: 'user',
  params: CommentIdParams,
  body: CommentInput,
  response: Comment,
  problems: [401, 403, 404],
})

export const deleteComment = defineContract({
  method: 'DELETE',
  path: '/api/v1/comments/{id}',
  operationId: 'deleteComment',
  summary: 'Delete a comment',
  description:
    'The author, the owner of the deck it is on, or a moderator. The comment is kept, without its content.',
  tags: ['Community'],
  auth: 'user',
  params: CommentIdParams,
  status: 204,
  problems: [401, 403, 404],
})

export const listRecentComments = defineContract({
  method: 'GET',
  path: '/api/v1/comments/recent',
  operationId: 'listRecentComments',
  summary: 'Recent comments',
  description:
    'Newest first, across cards and published decks; deleted comments are left out. `kind=card` gives the recent card reviews.',
  tags: ['Community'],
  query: pageQuery.extend({ kind: z.enum(['card', 'deck']).optional() }),
  response: CommentPage,
})

export const RatingState = component(
  'RatingState',
  z.object({
    rating: Rating,
    mine: z.number().int().min(1).max(5).nullable().describe('Your stars, or null'),
  }),
)

export const getCardRating = defineContract({
  method: 'GET',
  path: '/api/v1/cards/{slug}/rating',
  operationId: 'getCardRating',
  summary: 'Get a card’s rating and yours',
  description:
    'The community average and count, and the signed-in user’s own stars (`mine`, null when you have not rated it or nobody is signed in).',
  tags: ['Community'],
  params: CardSlugParams,
  response: RatingState,
  problems: [404],
})

export const rateCard = defineContract({
  method: 'PUT',
  path: '/api/v1/cards/{slug}/rating',
  operationId: 'rateCard',
  summary: 'Rate a card',
  description: 'One rating per user and card; rating again replaces it.',
  tags: ['Community'],
  auth: 'user',
  params: CardSlugParams,
  body: component('RatingInput', z.object({ stars: z.number().int().min(1).max(5) })),
  response: RatingState,
  problems: [401, 404],
})

export const unrateCard = defineContract({
  method: 'DELETE',
  path: '/api/v1/cards/{slug}/rating',
  operationId: 'unrateCard',
  summary: 'Remove your rating',
  tags: ['Community'],
  auth: 'user',
  params: CardSlugParams,
  response: RatingState,
  problems: [401, 404],
})

export const recordCardView = defineContract({
  method: 'POST',
  path: '/api/v1/cards/{slug}/view',
  operationId: 'recordCardView',
  summary: 'Count a card page view',
  description:
    'Adds one to today’s count. Counted at most once per client, card and hour; extra calls succeed without counting.',
  tags: ['Community'],
  params: CardSlugParams,
  status: 204,
  problems: [404],
})

export const listPopularCards = defineContract({
  method: 'GET',
  path: '/api/v1/cards/popular',
  operationId: 'listPopularCards',
  summary: 'Most viewed cards',
  tags: ['Community'],
  query: z.object({
    days: z.coerce.number().int().min(1).max(365).default(30),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
  response: component(
    'PopularCards',
    z.object({
      items: z.array(z.object({ views: z.number().int(), card: CardSummary })),
    }),
  ),
})
