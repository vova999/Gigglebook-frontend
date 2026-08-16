import { describe, expect, it } from 'vitest'
import { formatDateLike, formatYMD } from '@/lib/home/gramps-dates'

describe('formatYMD', () => {
  it('speaks whatever precision is there', () => {
    expect(formatYMD({ y: 1975, m: 4, d: 30 })).toBe('30 April 1975')
    expect(formatYMD({ y: 1975, m: 4, d: 0 })).toBe('April 1975')
    expect(formatYMD({ y: 1975, m: 0, d: 0 })).toBe('1975')
    expect(formatYMD(null)).toBe('')
  })
})

describe('formatDateLike', () => {
  it('turns a profile ISO string into words', () => {
    expect(formatDateLike('1975-04-30')).toBe('30 April 1975')
    expect(formatDateLike('1975-04')).toBe('April 1975')
  })

  it('reads a raw Gramps date object', () => {
    expect(formatDateLike({ dateval: [30, 4, 1975, false] })).toBe('30 April 1975')
  })

  it('is empty for text it cannot read — the caller keeps the original', () => {
    expect(formatDateLike('Tết năm Thìn')).toBe('')
    expect(formatDateLike(undefined)).toBe('')
  })
})
