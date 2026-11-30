import { z } from 'zod'
import { component } from './registry'

export const ProblemFieldError = component(
  'ProblemFieldError',
  z.object({
    location: z.enum(['params', 'query', 'body']).describe('Which part of the request was invalid'),
    path: z.string().describe('Dotted path to the offending field; empty for the whole part'),
    message: z.string(),
    code: z.string().describe('Machine-readable issue code'),
  }),
)
export type ProblemFieldError = z.infer<typeof ProblemFieldError>

/** RFC 9457 problem details. Every error response from the API has this shape. */
export const Problem = component(
  'Problem',
  z.object({
    type: z.string().describe('A URI reference identifying the problem type'),
    title: z.string().describe('Short, human-readable summary of the problem type'),
    status: z.number().int().describe('The HTTP status code'),
    detail: z.string().describe('Human-readable explanation specific to this occurrence'),
    errors: z
      .array(ProblemFieldError)
      .describe('Field-level errors; empty unless validation failed'),
  }),
  'Problem details (RFC 9457).',
)
export type Problem = z.infer<typeof Problem>

/** Problem `type` URIs used by the API. `about:blank` means the status code says it all. */
export const PROBLEM_TYPES = {
  generic: 'about:blank',
  validation: 'urn:conquest:problem:validation-failed',
  notFound: 'urn:conquest:problem:not-found',
  unauthenticated: 'urn:conquest:problem:unauthenticated',
  forbidden: 'urn:conquest:problem:forbidden',
  invalidCredentials: 'urn:conquest:problem:invalid-credentials',
  usernameTaken: 'urn:conquest:problem:username-taken',
  rateLimited: 'urn:conquest:problem:rate-limited',
  deckInvalid: 'urn:conquest:problem:deck-invalid',
  invalidUpload: 'urn:conquest:problem:invalid-upload',
} as const
