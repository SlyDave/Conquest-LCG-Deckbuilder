import { PROBLEM_TYPES, type Problem, type ProblemFieldError } from '../../shared/api/problem'

const TITLES: Record<number, string> = {
  400: 'Invalid request',
  401: 'Not signed in',
  403: 'Not allowed',
  404: 'Not found',
  405: 'Method not allowed',
  409: 'Conflict',
  413: 'Request too large',
  415: 'Unsupported media type',
  429: 'Too many requests',
  500: 'Server error',
}

/**
 * An error that becomes an RFC 9457 problem response. Throw it from a handler or service;
 * `defineApiHandler` turns it into the response.
 */
export class ApiProblem extends Error {
  readonly status: number
  readonly type: string
  readonly title: string
  readonly errors: ProblemFieldError[]
  readonly headers: Record<string, string>

  constructor(
    status: number,
    detail: string,
    options: {
      type?: string
      title?: string
      errors?: ProblemFieldError[]
      headers?: Record<string, string>
    } = {},
  ) {
    super(detail)
    this.name = 'ApiProblem'
    this.status = status
    this.type = options.type ?? PROBLEM_TYPES.generic
    this.title = options.title ?? TITLES[status] ?? 'Error'
    this.errors = options.errors ?? []
    this.headers = options.headers ?? {}
  }

  toJSON(): Problem {
    return {
      type: this.type,
      title: this.title,
      status: this.status,
      detail: this.message,
      errors: this.errors,
    }
  }
}

export const problems = {
  validation: (errors: ProblemFieldError[], detail = 'Some of the request is not valid.') =>
    new ApiProblem(400, detail, { type: PROBLEM_TYPES.validation, errors }),
  notFound: (detail: string) => new ApiProblem(404, detail, { type: PROBLEM_TYPES.notFound }),
  unauthenticated: (detail = 'You need to sign in to do that.') =>
    new ApiProblem(401, detail, { type: PROBLEM_TYPES.unauthenticated }),
  forbidden: (detail = 'You are not allowed to do that.') =>
    new ApiProblem(403, detail, { type: PROBLEM_TYPES.forbidden }),
  invalidCredentials: () =>
    new ApiProblem(401, 'The username or password is incorrect.', {
      type: PROBLEM_TYPES.invalidCredentials,
      title: 'Sign-in failed',
    }),
  usernameTaken: () =>
    new ApiProblem(409, 'That username is already taken.', {
      type: PROBLEM_TYPES.usernameTaken,
      errors: [
        {
          location: 'body',
          path: 'username',
          message: 'That username is already taken.',
          code: 'taken',
        },
      ],
    }),
  rateLimited: (retryAfterSeconds: number) =>
    new ApiProblem(429, 'Too many attempts. Please wait a while and try again.', {
      type: PROBLEM_TYPES.rateLimited,
      headers: { 'retry-after': String(retryAfterSeconds) },
    }),
  internal: () => new ApiProblem(500, 'Something went wrong on our side.'),
}

/** Turns anything thrown into a problem: our own, an HTTP error from the runtime, or a crash. */
export function toApiProblem(error: unknown): ApiProblem {
  if (error instanceof ApiProblem) return error
  const status = httpStatusOf(error)
  if (status !== undefined && status < 500) {
    const message = error instanceof Error && error.message ? error.message : undefined
    return new ApiProblem(status, message ?? TITLES[status] ?? 'Request failed.')
  }
  return problems.internal()
}

function httpStatusOf(error: unknown): number | undefined {
  if (!(error instanceof Error)) return undefined
  const candidate = error as Error & { status?: unknown; statusCode?: unknown }
  const status = candidate.status ?? candidate.statusCode
  return typeof status === 'number' && status >= 400 && status < 600 ? status : undefined
}
