'use client'

/**
 * Living Home — three zones, one feed.
 *
 *  · The Living (main column): greeting + presence, then the family feed.
 *  · Your families (top of the right rail): one doorway per family space —
 *    its own page, with its members, your place in its tree, and its
 *    memories alone. The feed below merges them; this is how you step into
 *    just one.
 *  · Remembrance (right rail): the approaching giỗ as the anchor, "ahead",
 *    and "on this day" — all past-tense, gathered in one place.
 *
 * Navigation (the tree, people, search) lives in the top bar; memories are
 * found through people and time, not filing-cabinet category sections.
 */

import '@/app/vietfam.css'
import { useMyName } from '@/hooks/use-user'
import { useMergedGio } from '@/hooks/use-merged-gio'
import { givenName } from '@/lib/home/greeting'
import { HomeHeader } from '@/components/home/home-header'
import { ClaimPrompt } from '@/components/home/claim-prompt'
import { AltarCard } from '@/components/home/altar-card'
import { FeedSection } from '@/components/home/feed-section'
import { RailFamilies } from '@/components/home/rail-families'
import { RailGioAhead } from '@/components/home/rail-gio-ahead'
import { RailOnThisDay } from '@/components/home/rail-on-this-day'
import { t } from '@/lib/i18n'

export default function HomePage() {
  const myName = useMyName()
  // Merged across every signed-in house — the soonest giỗ anywhere anchors
  // the altar, whichever family space it belongs to.
  const { entries: candidates } = useMergedGio(120)
  const soonest = candidates[0]
  // A giỗ inside the week turns the composer into an invitation to remember
  // them — pre-tagged, kept in their family. On the day itself the altar
  // owns that moment, so the prompt stands down.
  const gioPrompt =
    soonest && soonest.daysUntil > 0 && soonest.daysUntil <= 7
      ? {
          about: { handle: soonest.personHandle, name: soonest.name },
          targetHouseId: soonest.houseId,
          prompt:
            soonest.daysUntil === 1
              ? t('Giỗ của {name} is in 1 day — share a memory of them', { name: soonest.name })
              : t('Giỗ của {name} is in {n} days — share a memory of them', {
                  name: soonest.name,
                  n: soonest.daysUntil,
                }),
        }
      : undefined

  return (
    <div className="vietfam" style={{ minHeight: 'calc(100vh - 4rem)' }}>
      <div className="vf-home">
        {/* The Living */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: 36, minWidth: 0 }}>
          <HomeHeader />
          <ClaimPrompt />
          <AltarCard candidate={candidates[0] ?? null} />
          <FeedSection givenName={myName ? givenName(myName) : undefined} gioPrompt={gioPrompt} />
        </main>

        {/* Your families, then Remembrance */}
        <aside className="vf-home-rail">
          <RailFamilies />
          <div className="vf-rail-zone-label">{t('· Remembrance')}</div>
          <RailOnThisDay />
          <RailGioAhead />
        </aside>
      </div>

      <footer
        style={{
          padding: '20px 28px 28px',
          borderTop: '1px solid var(--vf-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          background: 'var(--paper-50)',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 9,
            letterSpacing: '0.18em',
            color: 'var(--bronze-500)',
            textTransform: 'uppercase',
          }}
        >
          {t('VietFam · Held in remembrance · MMXXVI · Your record, exportable always')}
        </span>
        <span
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 9,
            letterSpacing: '0.16em',
            color: 'var(--vf-fg-4)',
            textTransform: 'uppercase',
          }}
        >
          {t('Privacy · Open data · TV · EN')}
        </span>
      </footer>
    </div>
  )
}
