import { meta } from '../../shared/api'
import { defineApiHandler } from '../utils/api-handler'

/**
 * Scalar's standalone bundle, served by this app: scripts/build-scalar.ts copies it from the
 * pinned @scalar/api-reference package and Nitro serves it as a public asset.
 */
const SCALAR_BUNDLE = '/_scalar/api-reference.js'

const page = `<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Conquest Deckbuilder API reference</title>
  </head>
  <body>
    <noscript>
      The interactive reference needs JavaScript. The raw description is at
      <a href="/api/openapi.json">/api/openapi.json</a>.
    </noscript>
    <div id="app"></div>
    <script src="${SCALAR_BUNDLE}"></script>
    <script>
      if (window.Scalar) {
        Scalar.createApiReference('#app', { url: '/api/openapi.json', theme: 'default' })
      } else {
        document.getElementById('app').innerHTML =
          '<p style="font-family: sans-serif; padding: 2rem">The API reference viewer could not be loaded. The raw OpenAPI description is at <a href="/api/openapi.json">/api/openapi.json</a>.</p>'
      }
    </script>
  </body>
</html>
`

export default defineApiHandler(meta.apiReference, () => page)
