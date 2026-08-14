import { describe, expect, it } from 'vitest'
import { looksLikeId, resolveMyName } from '@/lib/identity/my-name'

const UUID = '4843312a-5e10-4570-8864-16b732c3993b'

describe('looksLikeId', () => {
  it('recognises the machine ids that must never be shown as names', () => {
    expect(looksLikeId(UUID)).toBe(true)
    expect(looksLikeId('a'.repeat(32))).toBe(true)
    expect(looksLikeId('vf-25f82f33-691cb6ff', 'vf-25f82f33-691cb6ff')).toBe(true)
  })

  it('leaves real names alone', () => {
    expect(looksLikeId('Nguyễn Ngọc Tú')).toBe(false)
    expect(looksLikeId('Bảo')).toBe(false)
    expect(looksLikeId('Anna')).toBe(false)
  })
})

describe('resolveMyName', () => {
  it('prefers the account name — it updates instantly on rename', () => {
    expect(
      resolveMyName({
        accountName: 'Tú Nguyễn',
        profileName: 'Old Cached Name',
        grampsFullName: 'Older Still',
      })
    ).toBe('Tú Nguyễn')
  })

  it('falls back to the family profile, then Gramps, then the username', () => {
    expect(resolveMyName({ profileName: 'Rể Tú', grampsFullName: 'Owner' })).toBe('Rể Tú')
    expect(resolveMyName({ grampsFullName: 'Owner' })).toBe('Owner')
    expect(resolveMyName({ grampsUsername: 'vf-admin' })).toBe('vf-admin')
  })

  it('never returns a machine id, even when it is the only candidate', () => {
    expect(resolveMyName({ accountName: UUID, grampsUsername: UUID, sub: UUID })).toBeNull()
    expect(resolveMyName({ grampsUsername: 'b'.repeat(32) })).toBeNull()
    expect(resolveMyName({ grampsUsername: 'vf-x-y', sub: 'vf-x-y' })).toBeNull()
  })

  it('never returns the old "You" placeholder', () => {
    expect(resolveMyName({ grampsFullName: 'You' })).toBeNull()
    expect(resolveMyName({ accountName: 'You', profileName: 'Bà Nội' })).toBe('Bà Nội')
  })

  it('skips blank and whitespace-only candidates, and trims what it returns', () => {
    expect(resolveMyName({ accountName: '   ', profileName: '  Chi  ' })).toBe('Chi')
    expect(resolveMyName({})).toBeNull()
    expect(resolveMyName({ accountName: null, profileName: undefined })).toBeNull()
  })
})
