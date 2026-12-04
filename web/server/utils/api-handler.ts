import {
  defineHandler,
  getQuery,
  getRouterParams,
  isNuxtError,
  readBody,
  setResponseStatus,
  type RequestEvent,
} from 'nuxt/server'
import type { z } from 'zod'
import type { ApiContract } from '../../shared/api/contract'
import type { Problem, ProblemFieldError } from '../../shared/api/problem'
import type { Db } from '../db/client'
import { getDb } from './db'
import { ApiProblem, problems, toApiProblem } from './problem'

export interface ApiHandlerContext<
  Params extends z.ZodObject,
  Query extends z.ZodObject,
  Body extends z.ZodType,
> {
  event: RequestEvent
  db: Db
  params: z.output<Params>
  query: z.output<Query>
  body: z.output<Body>
}

export type ApiEventHandler<Response extends z.ZodType> = ((
  event: RequestEvent,
) => Promise<z.output<Response> | Problem | null>) & {
  /** The contract the handler serves; the drift tests read it. */
  contract: ApiContract
}

const checkResponses = process.env.NODE_ENV !== 'production'

/**
 * Defines a route handler from its contract: validates the path parameters, query and body
 * with the contract's schemas, answers invalid input with a 400 problem, and turns any
 * thrown `ApiProblem` (or other error) into an RFC 9457 response. Outside production, the
 * handler's result is also checked against the response schema, so contracts cannot drift.
 */
export function defineApiHandler<
  Params extends z.ZodObject,
  Query extends z.ZodObject,
  Body extends z.ZodType,
  Response extends z.ZodType,
>(
  contract: ApiContract<Params, Query, Body, Response>,
  handler: (
    context: ApiHandlerContext<Params, Query, Body>,
  ) => z.input<Response> | Promise<z.input<Response>>,
): ApiEventHandler<Response> {
  const run = async (event: RequestEvent) => {
    try {
      const errors: ProblemFieldError[] = []
      const params = validate(
        'params',
        contract.params,
        getRouterParams(event, { decode: true }),
        errors,
      )
      const query = validate('query', contract.query, getQuery(event), errors)
      const body = contract.body
        ? validate('body', contract.body, await readJsonBody(event), errors)
        : undefined
      if (errors.length > 0) throw problems.validation(errors)

      const result = await handler({
        event,
        db: getDb(event),
        params: params as z.output<Params>,
        query: query as z.output<Query>,
        body: body as z.output<Body>,
      })

      if (contract.response && checkResponses) {
        const checked = contract.response.safeParse(result)
        if (!checked.success) {
          console.error(
            `[api] ${contract.operationId} returned a body that does not match its contract`,
            checked.error.issues,
          )
          throw problems.internal()
        }
      }
      const status = contract.status ?? 200
      setResponseStatus(event, status)
      if (contract.responseType) event.res.headers.set('content-type', contract.responseType)
      if (status === 204) return null
      return result as z.output<Response>
    } catch (error) {
      const problem = toApiProblem(error)
      if (problem.status >= 500) console.error(`[api] ${contract.operationId} failed`, error)
      return sendProblem(event, problem)
    }
  }
  // defineHandler hands Nitro's h3 event over in the portable, web-standard shape.
  return Object.assign(defineHandler(run), { contract: contract as unknown as ApiContract })
}

/** Writes a problem's status and headers to the response and returns its body. */
export function sendProblem(event: RequestEvent, problem: ApiProblem): Problem {
  setResponseStatus(event, problem.status)
  event.res.headers.set('content-type', 'application/problem+json')
  for (const [name, value] of Object.entries(problem.headers)) event.res.headers.set(name, value)
  return problem.toJSON()
}

function validate(
  location: ProblemFieldError['location'],
  schema: z.ZodType | undefined,
  input: unknown,
  errors: ProblemFieldError[],
): unknown {
  if (!schema) return {}
  const result = schema.safeParse(input)
  if (result.success) return result.data
  for (const issue of result.error.issues) {
    errors.push({
      location,
      path: issue.path.map(String).join('.'),
      message: issue.message,
      code: issue.code,
    })
  }
  return undefined
}

async function readJsonBody(event: RequestEvent): Promise<unknown> {
  // JSON only: a cross-site HTML form cannot send it, which keeps writes CSRF-safe alongside
  // the SameSite session cookie.
  const type = event.req.headers.get('content-type') ?? ''
  if (event.req.body !== null && !/^application\/([\w.+-]+\+)?json\b/i.test(type)) {
    throw new ApiProblem(415, 'Send the request body as JSON (Content-Type: application/json).')
  }
  try {
    return await readBody(event)
  } catch (error) {
    if (isNuxtError(error) && error.status === 400) {
      throw problems.validation(
        [{ location: 'body', path: '', message: 'Not valid JSON.', code: 'invalid_json' }],
        'The request body is not valid JSON.',
      )
    }
    throw error
  }
}
