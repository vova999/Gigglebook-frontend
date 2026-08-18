import { describe, expect, it } from 'vitest'
import { avatarInitial, avatarSeed } from '@/lib/identity/avatar'

/**
 * The letter on a faceless avatar. It exists so a member with no photograph
 * still reads as a person rather than as an unfinished placeholder, which
 * means the one thing it must get right is WHICH letter: Vietnamese puts the
 * given name last, and an avatar showing the honorific ("Bà nội Mai" → B) or
 * the clan name ("Nguyễn Ngọc Tú" → N) is somebody else's initial.
 */
describe('avatarInitial', () => {
  it('takes the Vietnamese given name, which is the last token', () => {
    expect(avatarInitial('Nguyễn Ngọc Tú')).toBe('T')
    expect(avatarInitial('Bà nội Mai')).toBe('M')
    expect(avatarInitial('Lê Hồng Quang')).toBe('Q')
  })

  it('keeps the diacritic rather than folding it away', () => {
    expect(avatarInitial('Trần Thị Ước')).toBe('Ư')
    expect(avatarInitial('Phạm Đức')).toBe('Đ')
  })

  it('lands on the surname for a Western name, and on the first letter of an email', () => {
    expect(avatarInitial('Robert F. Garner')).toBe('G')
    expect(avatarInitial('nguyenngoctu1112@gmail.com')).toBe('N')
  })

  it('survives the shapes a display name actually arrives in', () => {
    expect(avatarInitial('  Eugene   Stanley  Garner  ')).toBe('G')
    expect(avatarInitial('')).toBe('')
    expect(avatarInitial('   ')).toBe('')
    expect(avatarInitial(undefined)).toBe('')
    expect(avatarInitial(null)).toBe('')
  })
})

describe('avatarSeed', () => {
  it('gives one person one colour, every time and everywhere', () => {
    expect(avatarSeed('Cô Hoa')).toBe(avatarSeed('Cô Hoa'))
    expect(avatarSeed('Cô Hoa')).not.toBe(avatarSeed('Chú Hùng'))
  })

  it('is a non-negative index — it is used modulo the palette length', () => {
    for (const name of ['Bà nội Mai', 'Lewis Anderson Garner von Zieliński', '', 'ẫ']) {
      expect(avatarSeed(name)).toBeGreaterThanOrEqual(0)
      expect(Number.isFinite(avatarSeed(name))).toBe(true)
    }
  })
})
