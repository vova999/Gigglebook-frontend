import { describe, expect, it } from 'vitest'
import { scopeOf, sectionLabel } from '@/lib/family-scope'

describe('scopeOf', () => {
  it('treats the pages that read every family as merged', () => {
    expect(scopeOf('/home')).toBe('merged')
    expect(scopeOf('/feed')).toBe('merged')
    expect(scopeOf('/lich-gio')).toBe('merged')
  })

  it('treats single-family workspaces as scoped', () => {
    expect(scopeOf('/tree')).toBe('scoped')
    expect(scopeOf('/people')).toBe('scoped')
    // Search asks "who is in THIS family" — it does not span houses.
    expect(scopeOf('/search')).toBe('scoped')
    expect(scopeOf('/search?q=bao')).toBe('scoped')
    expect(scopeOf('/people/abc123')).toBe('scoped')
    expect(scopeOf('/map')).toBe('scoped')
    expect(scopeOf('/media')).toBe('scoped')
    expect(scopeOf('/media/xyz')).toBe('scoped')
    expect(scopeOf('/events/e1')).toBe('scoped')
  })

  it('treats account-level pages as having no family context', () => {
    expect(scopeOf('/login')).toBe('account')
    expect(scopeOf('/settings/user')).toBe('account')
    expect(scopeOf('/profile')).toBe('account')
    expect(scopeOf('/invite/abc')).toBe('account')
    expect(scopeOf('/reset/code')).toBe('account')
    expect(scopeOf('/family/h1')).toBe('account') // names its own family
  })

  it('survives empty and root paths', () => {
    expect(scopeOf('')).toBe('scoped')
    expect(scopeOf('/')).toBe('scoped')
  })
})

describe('sectionLabel', () => {
  it('names the section a scoped page belongs to', () => {
    expect(sectionLabel('/people/abc')).toBe('People')
    expect(sectionLabel('/media')).toBe('Photos')
    expect(sectionLabel('/tree')).toBe('Family tree')
    expect(sectionLabel('/search?q=bao')).toBe('Search')
  })

  it('falls back for unknown sections', () => {
    expect(sectionLabel('/whatever')).toBe('This family')
  })
})
