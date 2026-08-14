import { describe, expect, it } from 'vitest'
import { shouldShowClaimPrompt, SNOOZE_MS } from '@/lib/home/claim-prompt'

const NOW = 1_800_000_000_000

describe('shouldShowClaimPrompt', () => {
  it('stays quiet once you have claimed someone', () => {
    expect(shouldShowClaimPrompt({ claimed: true, snoozedUntil: null, now: NOW })).toBe(false)
  })

  it('asks an unclaimed member who has never dismissed it', () => {
    expect(shouldShowClaimPrompt({ claimed: false, snoozedUntil: null, now: NOW })).toBe(true)
  })

  it('respects a live snooze', () => {
    expect(
      shouldShowClaimPrompt({ claimed: false, snoozedUntil: NOW + SNOOZE_MS, now: NOW })
    ).toBe(false)
  })

  it('comes back after the snooze expires — the whole point of not dismissing forever', () => {
    const snoozedAt = NOW - SNOOZE_MS - 1
    expect(
      shouldShowClaimPrompt({
        claimed: false,
        snoozedUntil: snoozedAt + SNOOZE_MS,
        now: NOW,
      })
    ).toBe(true)
  })

  it('a claim wins over an expired snooze', () => {
    expect(shouldShowClaimPrompt({ claimed: true, snoozedUntil: NOW - 1, now: NOW })).toBe(false)
  })
})
