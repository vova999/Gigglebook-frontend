import { describe, expect, it } from 'vitest'
import { grampsErrorMessage } from '@/lib/api/client'

const res = (status: number, statusText: string) =>
  ({ status, statusText }) as Response

describe('grampsErrorMessage', () => {
  // The shape object endpoints use.
  it('reads the nested error message', () => {
    expect(
      grampsErrorMessage(
        { error: { code: 400, message: 'Error while updating object' } },
        res(400, 'BAD REQUEST'),
        'fallback'
      )
    ).toBe('Error while updating object')
  })

  // The shape the JWT layer uses — verified live: an expired token answers
  // 401 UNAUTHORIZED with exactly this body. Reading only `error.message`
  // told someone adding a photo "UNAUTHORIZED" and nothing more.
  it('reads the bare message an auth failure returns', () => {
    expect(
      grampsErrorMessage({ message: 'Token has expired' }, res(401, 'UNAUTHORIZED'), 'fallback')
    ).toBe('Token has expired')
  })

  it('prefers the nested message when both are present', () => {
    expect(
      grampsErrorMessage(
        { message: 'outer', error: { message: 'inner' } },
        res(400, 'BAD REQUEST'),
        'fallback'
      )
    ).toBe('inner')
  })

  it('falls back to the reason phrase when the body says nothing', () => {
    expect(grampsErrorMessage(null, res(500, 'INTERNAL SERVER ERROR'), 'fallback')).toBe(
      'INTERNAL SERVER ERROR'
    )
    expect(grampsErrorMessage({}, res(500, 'INTERNAL SERVER ERROR'), 'fallback')).toBe(
      'INTERNAL SERVER ERROR'
    )
  })

  it("falls back to the caller's phrase when even that is empty", () => {
    expect(grampsErrorMessage(null, res(0, ''), 'Failed to upload media')).toBe(
      'Failed to upload media'
    )
  })

  it('ignores a non-string message rather than rendering [object Object]', () => {
    expect(grampsErrorMessage({ message: { nested: true } }, res(400, 'BAD REQUEST'), 'x')).toBe(
      'BAD REQUEST'
    )
  })
})
