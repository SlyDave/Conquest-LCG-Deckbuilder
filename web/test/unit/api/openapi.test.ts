import { describe, expect, it } from 'vitest'
import { contracts } from '../../../shared/api'
import type { ApiEventHandler } from '../../../server/utils/api-handler'
import { buildOpenApiDocument } from '../../../server/utils/openapi'
import { apiDir, listRouteFiles, normalisePath } from './harness'

const key = (method: string, path: string) => `${method.toUpperCase()} ${normalisePath(path)}`

describe('OpenAPI document', () => {
  const doc = buildOpenApiDocument()

  it('is an OpenAPI 3.1 document', () => {
    expect(doc.openapi).toMatch(/^3\.1\./)
    expect(doc.info.title).toBeTruthy()
    expect(doc.info.version).toBeTruthy()
    expect(JSON.parse(JSON.stringify(doc))).toEqual(doc)
  })

  it('lists every route exactly once, with a unique operationId', () => {
    const operations = Object.entries(doc.paths).flatMap(([path, methods]) =>
      Object.entries(methods).map(([method, op]) => ({
        key: key(method, path),
        op: op as { operationId: string; tags: string[]; responses: object },
      })),
    )
    expect(operations.map((o) => o.key).sort()).toEqual(
      contracts.map((c) => key(c.method, c.path)).sort(),
    )
    const ids = operations.map((o) => o.op.operationId)
    expect(new Set(ids).size).toBe(ids.length)
    for (const { op } of operations) {
      expect(op.tags.length).toBeGreaterThan(0)
      expect(Object.keys(op.responses).length).toBeGreaterThan(0)
    }
  })

  it('declares every path parameter', () => {
    for (const [path, methods] of Object.entries(doc.paths)) {
      const names = [...path.matchAll(/\{(\w+)\}/g)].map((m) => m[1])
      for (const op of Object.values(methods) as { parameters: { name: string; in: string }[] }[]) {
        expect(op.parameters.filter((p) => p.in === 'path').map((p) => p.name)).toEqual(names)
      }
    }
  })

  it('resolves every $ref to a component', () => {
    const refs = new Set<string>()
    const walk = (value: unknown) => {
      if (Array.isArray(value)) value.forEach(walk)
      else if (value && typeof value === 'object') {
        for (const [k, v] of Object.entries(value)) {
          if (k === '$ref' && typeof v === 'string') refs.add(v)
          else walk(v)
        }
      }
    }
    walk(doc)
    expect(refs.size).toBeGreaterThan(10)
    for (const ref of refs) {
      const [, section, name] = /^#\/components\/(schemas|responses)\/(.+)$/.exec(ref) ?? []
      expect(section, ref).toBeDefined()
      const components = doc.components[section as 'schemas' | 'responses'] as Record<
        string,
        unknown
      >
      expect(components[name!], ref).toBeDefined()
    }
    expect(doc.components.schemas).toHaveProperty('CardSummary')
    expect(doc.components.schemas).toHaveProperty('Problem')
  })

  it('documents the legacy routes under the Legacy tag only', () => {
    for (const [path, methods] of Object.entries(doc.paths)) {
      for (const op of Object.values(methods) as { tags: string[] }[]) {
        const legacy = path.startsWith('/api/tts') || path.startsWith('/api/iridial')
        expect(op.tags.includes('Legacy'), path).toBe(legacy)
        if (path.startsWith('/api/v1/')) expect(op.tags).not.toContain('Legacy')
      }
    }
  })

  it('describes invalid input as a problem response', () => {
    const search = doc.paths['/api/v1/cards']!.get as { responses: Record<string, unknown> }
    expect(search.responses['400']).toEqual({ $ref: '#/components/responses/BadRequest' })
    expect(doc.components.responses.BadRequest.content).toHaveProperty('application/problem+json')
  })
})

describe('contracts and route files', () => {
  const files = listRouteFiles()

  it('have a contract for every route file, and a route file for every contract', () => {
    expect(files.map((f) => key(f.method, f.path))).toEqual(
      expect.arrayContaining(contracts.map((c) => key(c.method, c.path))),
    )
    expect(files.map((f) => key(f.method, f.path)).sort()).toEqual(
      contracts.map((c) => key(c.method, c.path)).sort(),
    )
  })

  it('serve each route with the handler built from its own contract', async () => {
    for (const file of files) {
      const module = (await import(`${apiDir}/${file.file}`)) as {
        default: Partial<ApiEventHandler<never>>
      }
      const contract = module.default.contract
      expect(contract, `${file.file} must export defineApiHandler(contract, …)`).toBeDefined()
      expect(key(contract!.method, contract!.path)).toBe(key(file.method, file.path))
    }
  })
})
