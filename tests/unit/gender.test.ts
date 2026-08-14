import { describe, expect, it } from 'vitest'
import { FEMALE, MALE, UNKNOWN, genderLabel, toGenderCode } from '@/lib/people/gender'

describe('gender codes', () => {
  it('follows Gramps: 0 is female, 2 is unknown', () => {
    // Verified against gramps.gen.lib.Person in the running container. The
    // forms used to say 0 = Unknown and 2 = Female, so picking "Female"
    // stored "unknown" — this test exists to keep that from coming back.
    expect(FEMALE).toBe(0)
    expect(MALE).toBe(1)
    expect(UNKNOWN).toBe(2)
    expect(genderLabel(0)).toBe('Female')
    expect(genderLabel(2)).toBe('Unknown')
  })

  it('labels a missing or unrecognised code as unknown', () => {
    expect(genderLabel(undefined)).toBe('Unknown')
    expect(genderLabel(42)).toBe('Unknown')
  })

  it('narrows anything unexpected to unknown rather than into a form field', () => {
    expect(toGenderCode(1)).toBe(1)
    expect(toGenderCode(9)).toBe(UNKNOWN)
    expect(toGenderCode(undefined)).toBe(UNKNOWN)
  })
})
