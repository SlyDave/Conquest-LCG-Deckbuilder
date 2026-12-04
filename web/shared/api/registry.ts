import { z } from 'zod'

export interface ApiSchemaMeta {
  /** Name of the schema under `components.schemas` in the OpenAPI document. */
  id: string
  description?: string
}

/** Every schema registered here becomes a named, reusable OpenAPI component. */
export const apiSchemas = z.registry<ApiSchemaMeta>()

/** Registers a schema as a named OpenAPI component and returns it unchanged. */
export function component<T extends z.ZodType>(id: string, schema: T, description?: string): T {
  apiSchemas.add(schema, description ? { id, description } : { id })
  return schema
}
