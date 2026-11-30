import { readFile } from 'node:fs/promises'
import { defineHandler, getRouterParam } from 'nuxt/server'
import { avatarPath } from '../../../services/avatars'

/** Serves stored avatars. File names are random UUIDs, so they can be cached for good. */
export default defineHandler(async (event) => {
  const path = avatarPath(getRouterParam(event, 'file') ?? '')
  const notFound = () => new Response('Not found', { status: 404 })
  if (!path) return notFound()
  try {
    const bytes = await readFile(path)
    return new Response(bytes, {
      headers: {
        'content-type': 'image/webp',
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'none'",
      },
    })
  } catch {
    return notFound()
  }
})
