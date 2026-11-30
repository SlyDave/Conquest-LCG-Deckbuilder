import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { eq } from 'drizzle-orm'
import sharp from 'sharp'
import { PROBLEM_TYPES } from '../../shared/api/problem'
import { AVATAR_MAX_BYTES } from '../../shared/api/users'
import type { Db } from '../db/client'
import { users } from '../db/schema'
import { ApiProblem } from '../utils/problem'

export const AVATAR_SIZE = 256
export const AVATAR_URL_PREFIX = '/uploads/avatars/'
const AVATAR_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/

/** Where uploads are stored: `UPLOADS_DIR`, or `.data/uploads`. */
export function uploadsDir(): string {
  return resolve(process.env.UPLOADS_DIR ?? '.data/uploads')
}

/** The stored file for an avatar file name, or null for any name we would not have written. */
export function avatarPath(fileName: string): string | null {
  return AVATAR_FILE.test(fileName) ? join(uploadsDir(), 'avatars', fileName) : null
}

export type ImageKind = 'png' | 'jpeg' | 'webp'

/** Identifies PNG, JPEG and WebP by their magic bytes; anything else is null. */
export function sniffImage(bytes: Uint8Array): ImageKind | null {
  const starts = (...values: number[]) => values.every((v, i) => bytes[i] === v)
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png'
  if (starts(0xff, 0xd8, 0xff)) return 'jpeg'
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to))
  if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp'
  return null
}

const invalid = (status: 400 | 413 | 415, detail: string) =>
  new ApiProblem(status, detail, { type: PROBLEM_TYPES.invalidUpload })

/**
 * Reads the uploaded file from a multipart request. The client's file name and declared type
 * are ignored: only the bytes decide.
 */
export async function readAvatarUpload(request: Request, field = 'file'): Promise<Uint8Array> {
  const type = request.headers.get('content-type') ?? ''
  if (!/^multipart\/form-data\b/i.test(type)) {
    throw invalid(415, 'Send the image as multipart/form-data, in a part named “file”.')
  }
  const length = Number(request.headers.get('content-length') ?? 0)
  // Room for the multipart framing around a file at the limit.
  if (length > AVATAR_MAX_BYTES + 64 * 1024) {
    throw invalid(413, 'Avatars are at most 2 MB.')
  }
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    throw invalid(400, 'The upload could not be read.')
  }
  const file = form.get(field)
  if (!file || typeof file === 'string') {
    throw invalid(400, 'Attach the image in a part named “file”.')
  }
  if (file.size > AVATAR_MAX_BYTES) throw invalid(413, 'Avatars are at most 2 MB.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.byteLength > AVATAR_MAX_BYTES) throw invalid(413, 'Avatars are at most 2 MB.')
  if (!sniffImage(bytes)) throw invalid(415, 'Avatars must be PNG, JPEG or WebP images.')
  return bytes
}

/** Re-encodes to a square 256×256 WebP (dropping metadata), or throws a 415 problem. */
export async function toAvatarWebp(bytes: Uint8Array): Promise<Buffer> {
  try {
    return await sharp(bytes, { limitInputPixels: 50_000_000, failOn: 'error' })
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' })
      .webp({ quality: 82 })
      .toBuffer()
  } catch {
    throw invalid(415, 'The file could not be read as an image.')
  }
}

async function removeStoredAvatar(url: string | null): Promise<void> {
  if (!url?.startsWith(AVATAR_URL_PREFIX)) return
  const path = avatarPath(url.slice(AVATAR_URL_PREFIX.length))
  if (path) await rm(path, { force: true })
}

/** Stores a new avatar for the user and removes the old one. Returns the new URL. */
export async function saveAvatar(db: Db, userId: string, bytes: Uint8Array): Promise<string> {
  const webp = await toAvatarWebp(bytes)
  const fileName = `${crypto.randomUUID()}.webp`
  const dir = join(uploadsDir(), 'avatars')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, fileName), webp)
  const url = `${AVATAR_URL_PREFIX}${fileName}`
  const previous = db.select({ avatar: users.avatar }).from(users).where(eq(users.id, userId)).get()
  db.update(users).set({ avatar: url }).where(eq(users.id, userId)).run()
  await removeStoredAvatar(previous?.avatar ?? null)
  return url
}

export async function clearAvatar(db: Db, userId: string): Promise<void> {
  const previous = db.select({ avatar: users.avatar }).from(users).where(eq(users.id, userId)).get()
  db.update(users).set({ avatar: null }).where(eq(users.id, userId)).run()
  await removeStoredAvatar(previous?.avatar ?? null)
}
