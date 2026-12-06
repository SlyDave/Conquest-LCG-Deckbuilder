/**
 * Plain limits shared by the API contracts and the browser forms. Kept free of zod so a page
 * that only needs a number (a character counter, an upload check) does not pull the schema
 * library into its bundle; the contract modules re-export these.
 */
export const COMMENT_BODY_MAX = 5000

export const BIO_MAX = 500
export const DISPLAY_NAME_MAX = 50
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024
export const AVATAR_MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
