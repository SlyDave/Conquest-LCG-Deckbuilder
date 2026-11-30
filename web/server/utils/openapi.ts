import { z } from 'zod'
import { API_TAGS, contracts as allContracts } from '../../shared/api'
import type { ApiContract, ProblemStatus } from '../../shared/api/contract'
import { apiSchemas } from '../../shared/api/registry'
import { SESSION_COOKIE } from './session'

type JsonSchema = Record<string, unknown>

const COMPONENT_PREFIX = '#/components/schemas/'

const PROBLEM_RESPONSES: Record<400 | ProblemStatus, { name: string; description: string }> = {
  400: { name: 'BadRequest', description: 'The request is not valid; see `errors`.' },
  401: { name: 'Unauthorized', description: 'Not signed in, or the credentials are wrong.' },
  403: { name: 'Forbidden', description: 'Signed in, but not allowed to do this.' },
  404: { name: 'NotFound', description: 'No such resource.' },
  409: { name: 'Conflict', description: 'The request conflicts with existing data.' },
  413: { name: 'ContentTooLarge', description: 'The upload is too large.' },
  415: { name: 'UnsupportedMediaType', description: 'The upload is not an accepted type.' },
  429: { name: 'TooManyRequests', description: 'Rate limit reached; see `Retry-After`.' },
}

/** Points every `$ref` at `components.schemas` and drops per-schema keywords. */
function normalise(schema: JsonSchema, components: Record<string, JsonSchema>): JsonSchema {
  const { $schema: _schema, $id: _id, $defs, ...rest } = schema
  if ($defs && typeof $defs === 'object') {
    for (const [name, def] of Object.entries($defs as Record<string, JsonSchema>)) {
      components[name] ??= normalise(def, components)
    }
  }
  return rewriteRefs(rest) as JsonSchema
}

function rewriteRefs(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(rewriteRefs)
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, inner] of Object.entries(value)) {
      // z.number().int() bounds itself to the safe-integer range; that is noise in a document.
      if (key === 'minimum' && inner === Number.MIN_SAFE_INTEGER) continue
      if (key === 'maximum' && inner === Number.MAX_SAFE_INTEGER) continue
      out[key] =
        key === '$ref' && typeof inner === 'string'
          ? inner.replace(/^#\/\$defs\//, COMPONENT_PREFIX)
          : rewriteRefs(inner)
    }
    return out
  }
  return value
}

function toSchema(
  schema: z.ZodType,
  io: 'input' | 'output',
  components: Record<string, JsonSchema>,
): JsonSchema {
  const id = apiSchemas.get(schema)?.id
  if (id && io === 'output') return { $ref: `${COMPONENT_PREFIX}${id}` }
  const json = z.toJSONSchema(schema, {
    metadata: apiSchemas,
    io,
    unrepresentable: 'any',
  }) as JsonSchema
  return normalise(json, components)
}

function parameters(contract: ApiContract, components: Record<string, JsonSchema>) {
  const list: Record<string, unknown>[] = []
  for (const [location, schema] of [
    ['path', contract.params],
    ['query', contract.query],
  ] as const) {
    if (!schema) continue
    const object = toSchema(schema, 'input', components)
    const properties = (object.properties ?? {}) as Record<string, JsonSchema>
    const required = new Set((object.required as string[] | undefined) ?? [])
    for (const [name, property] of Object.entries(properties)) {
      const { description: fromJson, ...rest } = property
      // Descriptions on optional or preprocessed fields live on the zod wrapper.
      const description = fromJson ?? schema.shape[name]?.description
      list.push({
        name,
        in: location,
        required: location === 'path' || required.has(name),
        ...(description ? { description } : {}),
        schema: rest,
        ...(rest.type === 'array' ? { style: 'form', explode: true } : {}),
      })
    }
  }
  return list
}

/**
 * Builds the OpenAPI 3.1 document from the route contracts. Named schemas (registered with
 * `component()`) become `components.schemas`; everything else is inlined.
 */
export function buildOpenApiDocument(contracts: readonly ApiContract[] = allContracts) {
  const registry = z.toJSONSchema(apiSchemas, {
    io: 'output',
    unrepresentable: 'any',
    uri: (id) => `${COMPONENT_PREFIX}${id}`,
  }) as { schemas: Record<string, JsonSchema> }
  const components: Record<string, JsonSchema> = {}
  for (const [name, schema] of Object.entries(registry.schemas)) {
    components[name] = normalise(schema, components)
  }

  const paths: Record<string, Record<string, unknown>> = {}
  for (const contract of contracts) {
    const legacy = contract.tags.includes('Legacy')
    const responses: Record<string, unknown> = {}
    const status = contract.status ?? 200
    responses[String(status)] = {
      description: status === 204 ? 'Done; no content.' : 'Success.',
      ...(contract.response && status !== 204
        ? {
            content: {
              [contract.responseType ?? 'application/json']: {
                schema: toSchema(contract.response, 'output', components),
              },
            },
          }
        : {}),
    }
    const problemStatuses = new Set<400 | ProblemStatus>(contract.problems ?? [])
    if (!legacy && (contract.params || contract.query || contract.body || contract.upload))
      problemStatuses.add(400)
    for (const code of [...problemStatuses].sort()) {
      responses[String(code)] = {
        $ref: `#/components/responses/${PROBLEM_RESPONSES[code].name}`,
      }
    }

    const operation: Record<string, unknown> = {
      operationId: contract.operationId,
      summary: contract.summary,
      ...(contract.description ? { description: contract.description } : {}),
      tags: [...contract.tags],
      parameters: parameters(contract, components),
      ...(contract.upload
        ? {
            requestBody: {
              required: true,
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    required: [contract.upload.field],
                    properties: {
                      [contract.upload.field]: {
                        type: 'string',
                        contentMediaType: contract.upload.mediaTypes.join(', '),
                        maxLength: contract.upload.maxBytes,
                        description: `One of ${contract.upload.mediaTypes.join(', ')}; at most ${contract.upload.maxBytes} bytes`,
                      },
                    },
                  },
                },
              },
            },
          }
        : {}),
      ...(contract.body
        ? {
            requestBody: {
              required: true,
              content: {
                'application/json': { schema: toSchema(contract.body, 'input', components) },
              },
            },
          }
        : {}),
      responses,
      ...(contract.auth === 'user' ? { security: [{ sessionCookie: [] }] } : {}),
    }
    paths[contract.path] ??= {}
    paths[contract.path]![contract.method.toLowerCase()] = operation
  }

  return {
    openapi: '3.1.1',
    jsonSchemaDialect: 'https://json-schema.org/draft/2020-12/schema',
    info: {
      title: 'Conquest Deckbuilder API',
      version: '1.0.0',
      description:
        'Cards, planets, packs and accounts for the Warhammer 40,000: Conquest deckbuilder. Versioned routes live under `/api/v1`; errors are RFC 9457 problem details (`application/problem+json`).',
    },
    servers: [{ url: '/' }],
    tags: API_TAGS.map((t) => ({ ...t })),
    paths,
    components: {
      schemas: Object.fromEntries(
        Object.entries(components).sort(([a], [b]) => a.localeCompare(b)),
      ),
      responses: Object.fromEntries(
        Object.values(PROBLEM_RESPONSES).map(({ name, description }) => [
          name,
          {
            description,
            content: {
              'application/problem+json': { schema: { $ref: `${COMPONENT_PREFIX}Problem` } },
            },
          },
        ]),
      ),
      securitySchemes: {
        sessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: SESSION_COOKIE,
          description: 'Sealed session cookie set by sign-in.',
        },
      },
    },
  }
}

export type OpenApiDocument = ReturnType<typeof buildOpenApiDocument>
