import { describe, expect, it } from 'vitest'
import { switchLanding } from '@/hooks/use-houses'

describe('switchLanding (stay-in-place family switch)', () => {
  it('keeps feature pages with no per-tree identity in the path', () => {
    expect(switchLanding('/tree', 'h2')).toBe('/tree')
    expect(switchLanding('/map', 'h2')).toBe('/map')
    expect(switchLanding('/search', 'h2')).toBe('/search')
    expect(switchLanding('/home', 'h2')).toBe('/home')
    expect(switchLanding('/lich-gio', 'h2')).toBe('/lich-gio')
  })

  it('drops per-tree handles back to the section root', () => {
    expect(switchLanding('/people/abc123', 'h2')).toBe('/people')
    expect(switchLanding('/media/xyz', 'h2')).toBe('/media')
    expect(switchLanding('/events/e1', 'h2')).toBe('/events')
    expect(switchLanding('/notes/n1', 'h2')).toBe('/notes')
  })

  it('keeps entity list roots as-is', () => {
    expect(switchLanding('/people', 'h2')).toBe('/people')
    expect(switchLanding('/media', 'h2')).toBe('/media')
  })

  it('re-points the family page at the newly active family', () => {
    expect(switchLanding('/family/old-house', 'new-house')).toBe('/family/new-house')
  })

  it('falls back to home for unknown or account-level routes', () => {
    expect(switchLanding('/settings/user', 'h2')).toBe('/home')
    expect(switchLanding('/', 'h2')).toBe('/home')
    expect(switchLanding('/chat', 'h2')).toBe('/home')
  })
})
