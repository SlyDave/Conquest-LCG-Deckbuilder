import { meta } from '../../shared/api'
import { defineApiHandler } from '../utils/api-handler'
import { buildOpenApiDocument, type OpenApiDocument } from '../utils/openapi'

let document: OpenApiDocument | undefined

export default defineApiHandler(meta.openApiDocument, () => {
  document ??= buildOpenApiDocument()
  return document
})
