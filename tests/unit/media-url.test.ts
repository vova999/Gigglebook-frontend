import { describe, expect, it } from 'vitest'
import { mediaUrl } from '@/lib/api/social/media-url'

// NEXT_PUBLIC_SOCIAL_API_URL is unset under vitest, so the prefix is "" —
// what matters here is the branching, which is identical either way.
const BASE = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

describe('mediaUrl', () => {
  it('prefixes the social host onto root-relative uploads', () => {
    expect(mediaUrl('/media/abc.jpg')).toBe(`${BASE}/media/abc.jpg`)
  })

  it('leaves absolute urls untouched', () => {
    expect(mediaUrl('https://cdn.example/pic.png')).toBe('https://cdn.example/pic.png')
  })

  it('returns undefined for nothing-in-particular', () => {
    expect(mediaUrl(null)).toBeUndefined()
    expect(mediaUrl(undefined)).toBeUndefined()
    expect(mediaUrl('')).toBeUndefined()
    expect(mediaUrl('   ')).toBeUndefined()
  })

  it('is idempotent — re-absolutizing an absolute url is a no-op', () => {
    const once = mediaUrl('/media/abc.jpg')!
    expect(mediaUrl(once)).toBe(once)
  })
})
