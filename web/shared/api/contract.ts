import type { z } from 'zod'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/** Error responses a route may produce besides validation failures (always documented). */
export type ProblemStatus = 401 | 403 | 404 | 409 | 413 | 415 | 429

export interface ApiContract<
  Params extends z.ZodObject = z.ZodObject,
  Query extends z.ZodObject = z.ZodObject,
  Body extends z.ZodType = z.ZodType,
  Response extends z.ZodType = z.ZodType,
> {
  method: HttpMethod
  /** OpenAPI-style path, e.g. `/api/v1/cards/{slug}`. */
  path: string
  operationId: string
  summary: string
  description?: string
  tags: readonly string[]
  params?: Params
  query?: Query
  body?: Body
  /** A `multipart/form-data` file upload instead of a JSON body (the handler reads it). */
  upload?: { field: string; mediaTypes: readonly string[]; maxBytes: number }
  /** Success status; 200 unless stated. */
  status?: 200 | 201 | 204
  /** Success response body; omit for 204. */
  response?: Response
  /** Media type of the success response; `application/json` unless stated. */
  responseType?: string
  /** Who may call it: anyone (default), or a signed-in user. */
  auth?: 'none' | 'user'
  /** Problem statuses the route documents, besides 400 for invalid input. */
  problems?: readonly ProblemStatus[]
}

/** Identity function that keeps the literal types of a contract. */
export function defineContract<
  Params extends z.ZodObject = z.ZodObject<Record<string, never>>,
  Query extends z.ZodObject = z.ZodObject<Record<string, never>>,
  Body extends z.ZodType = z.ZodUndefined,
  Response extends z.ZodType = z.ZodUndefined,
>(
  contract: ApiContract<Params, Query, Body, Response>,
): ApiContract<Params, Query, Body, Response> {
  return contract
}
