/**
 * Where an uploaded image actually lives.
 *
 * The social service stores photos and avatars as root-relative paths
 * ("/media/<uuid>.jpg") because it doesn't know its own public hostname.
 * The browser needs an absolute URL, so every render point prefixes the
 * social base. One definition, so "what does a leading slash mean" can't
 * drift between posts and faces.
 *
 * Its own module (not client.ts) so a presentational component can import it
 * without pulling in the fetch wrapper and the token-refresh chain.
 */

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

export function mediaUrl(src?: string | null): string | undefined {
  if (!src) return undefined
  const trimmed = src.trim()
  if (!trimmed) return undefined
  return trimmed.startsWith('/') ? `${BASE_URL}${trimmed}` : trimmed
}
