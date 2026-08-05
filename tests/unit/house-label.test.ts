import { describe, expect, it } from 'vitest'
import { needsLabel } from '@/lib/auth/house-label'

describe('needsLabel', () => {
  it('flags houses still wearing their tree id', () => {
    expect(needsLabel({ label: '691cb6ff', treeId: '691cb6ff' })).toBe(true)
    expect(needsLabel({ label: '', treeId: 'abc' })).toBe(true)
  })

  it('never touches a house someone named', () => {
    expect(needsLabel({ label: 'Nhà Ngoại', treeId: 'dfa1ab0d' })).toBe(false)
    expect(needsLabel({ label: 'My family', treeId: null })).toBe(false)
  })
})
