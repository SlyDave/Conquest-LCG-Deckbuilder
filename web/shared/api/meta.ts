import { z } from 'zod'
import { defineContract } from './contract'

export const health = defineContract({
  method: 'GET',
  path: '/api/health',
  operationId: 'health',
  summary: 'Health check',
  tags: ['Meta'],
  response: z.object({ status: z.literal('ok') }),
})

export const openApiDocument = defineContract({
  method: 'GET',
  path: '/api/openapi.json',
  operationId: 'getOpenApiDocument',
  summary: 'This API description (OpenAPI 3.1)',
  tags: ['Meta'],
  response: z.record(z.string(), z.unknown()),
})

export const apiReference = defineContract({
  method: 'GET',
  path: '/api/docs',
  operationId: 'getApiReference',
  summary: 'Interactive API reference',
  tags: ['Meta'],
  response: z.string(),
  responseType: 'text/html',
})
