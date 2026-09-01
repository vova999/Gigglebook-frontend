import { describe, expect, it } from 'vitest'
import { defaultChiName } from '@/lib/home/chi-name'

describe('defaultChiName', () => {
  it('calls a grandfather ông and a grandmother bà, by given name', () => {
    expect(defaultChiName({ name: 'Nguyễn Văn Ba', gender: 1 })).toBe('Chi ông Ba')
    expect(defaultChiName({ name: 'Trần Thị Tư', gender: 0 })).toBe('Chi bà Tư')
  })

  it('names the chi plainly when the record does not say', () => {
    expect(defaultChiName({ name: 'Nguyễn Văn Ba', gender: 2 })).toBe('Chi Ba')
    expect(defaultChiName({ name: 'Nguyễn Văn Ba' })).toBe('Chi Ba')
  })

  it('takes a single-token name as it is', () => {
    expect(defaultChiName({ name: 'Ba', gender: 1 })).toBe('Chi ông Ba')
  })
})
