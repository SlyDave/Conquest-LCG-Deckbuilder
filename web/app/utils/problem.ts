/**
 * Reads RFC 9457 problem details out of a failed `$fetch` call, so forms can show the
 * server's own field errors and rate-limit messages.
 */
import type { Problem, ProblemFieldError } from '#shared/api/problem'

export interface ClientProblem {
  status: number
  title: string
  detail: string
  type: string
  errors: ProblemFieldError[]
  /** Seconds to wait, from a 429's Retry-After header. */
  retryAfter: number | null
}

interface FetchLikeError {
  statusCode?: number
  status?: number
  data?: unknown
  response?: { status?: number; headers?: Headers | { get?: (name: string) => string | null } }
  message?: string
}

function isProblemBody(value: unknown): value is Partial<Problem> {
  return typeof value === 'object' && value !== null && ('detail' in value || 'title' in value)
}

function parseRetryAfter(header: string | null | undefined): number | null {
  if (!header) return null
  const seconds = Number(header)
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds)
  const date = Date.parse(header)
  if (Number.isNaN(date)) return null
  return Math.max(0, Math.ceil((date - Date.now()) / 1000))
}

export function toProblem(error: unknown): ClientProblem {
  const e = (error ?? {}) as FetchLikeError
  const status = e.statusCode ?? e.status ?? e.response?.status ?? 0
  const body = isProblemBody(e.data) ? e.data : {}
  const retryAfter = parseRetryAfter(e.response?.headers?.get?.('retry-after'))
  return {
    status,
    title: body.title ?? (status ? `Error ${status}` : 'Network error'),
    detail:
      body.detail ??
      (status ? 'Something went wrong. Please try again.' : 'The server could not be reached.'),
    type: body.type ?? 'about:blank',
    errors: Array.isArray(body.errors) ? body.errors : [],
    retryAfter,
  }
}

/** Body field errors in the `{ name, message }` shape that `UForm.setErrors` takes. */
export function problemFieldErrors(problem: ClientProblem): { name: string; message: string }[] {
  return problem.errors
    .filter((e) => e.location === 'body' && e.path)
    .map((e) => ({ name: e.path, message: e.message }))
}

/** "1 minute", "45 seconds", "2 minutes" (British English, rounded up). */
export function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`
  const minutes = Math.ceil(seconds / 60)
  return `${minutes} minute${minutes === 1 ? '' : 's'}`
}

/** The message to show for a failed auth request. */
export function problemMessage(problem: ClientProblem): string {
  if (problem.status === 429) {
    return problem.retryAfter !== null
      ? `Too many attempts. Please wait ${formatWait(problem.retryAfter)} and try again.`
      : 'Too many attempts. Please wait a while and try again.'
  }
  return problem.detail
}
