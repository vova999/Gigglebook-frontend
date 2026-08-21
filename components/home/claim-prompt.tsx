'use client'

/**
 * "The family doesn't know who you are yet" — the one nudge toward claiming
 * your person record, shown on Home while you're unlinked in the family
 * you're browsing.
 *
 * Reads the same ['social','me'] query the app bar already holds, so it
 * costs no extra request. Dismissal snoozes for a week rather than
 * disappearing forever (lib/home/claim-prompt.ts).
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useHouses } from '@/hooks/use-houses'
import { useMyClaim } from '@/hooks/use-identity'
import { isIdentityAvailable } from '@/lib/api/social/identity-claims'
import { readSnooze, shouldShowClaimPrompt, snooze } from '@/lib/home/claim-prompt'
import { t } from '@/lib/i18n'

export function ClaimPrompt() {
  const { houses, activeId } = useHouses()
  const { myPersonHandle, isLoading } = useMyClaim()
  const [snoozedUntil, setSnoozedUntil] = useState<number | null>(null)
  const [ready, setReady] = useState(false)

  const active = houses.find((h) => h.id === activeId) ?? houses[0] ?? null
  const treeId = active?.treeId ?? null

  useEffect(() => {
    setSnoozedUntil(readSnooze(treeId))
    setReady(true)
  }, [treeId])

  if (!isIdentityAvailable() || !ready || isLoading || !active) return null
  if (
    !shouldShowClaimPrompt({
      claimed: Boolean(myPersonHandle),
      snoozedUntil,
      now: Date.now(),
    })
  ) {
    return null
  }

  return (
    <aside
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        flexWrap: 'wrap',
        padding: '14px 18px',
        borderRadius: 12,
        border: '1px solid var(--jade-100)',
        background: 'var(--jade-50)',
      }}
    >
      <p
        style={{
          margin: 0,
          fontFamily: 'var(--vf-font-display)',
          fontSize: 15,
          color: 'var(--vf-fg-2)',
          minWidth: 0,
        }}
      >
        <strong style={{ fontWeight: 500 }}>{active.label}</strong>{' '}
        {t("doesn't know who you are on the family tree yet.")}
      </p>
      <div style={{ display: 'flex', gap: 8, flex: '0 0 auto' }}>
        <button
          type="button"
          className="vf-btn vf-btn-ghost"
          style={{ fontSize: 12 }}
          onClick={() => {
            snooze(treeId)
            setSnoozedUntil(readSnooze(treeId))
          }}
        >
          {t('Later')}
        </button>
        <Link
          href={`/family/${active.id}`}
          className="vf-btn vf-btn-primary"
          style={{ fontSize: 12, textDecoration: 'none' }}
        >
          {t('Find yourself')}
        </Link>
      </div>
    </aside>
  )
}
