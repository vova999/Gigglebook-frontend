'use client'

/**
 * Living Home — two zones, one feed.
 *
 *  · The Living (main column): greeting + presence, then the family feed.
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
import { RailGioAhead } from '@/components/home/rail-gio-ahead'
import { RailOnThisDay } from '@/components/home/rail-on-this-day'

export default function HomePage() {
  const myName = useMyName()
  // Merged across every signed-in house — the soonest giỗ anywhere anchors
  // the altar, whichever family space it belongs to.
  const { entries: candidates } = useMergedGio(120)

  return (
    <div className="vietfam" style={{ minHeight: 'calc(100vh - 4rem)' }}>
      <div className="vf-home">
        {/* The Living */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: 36, minWidth: 0 }}>
          <HomeHeader />
          <ClaimPrompt />
          <AltarCard candidate={candidates[0] ?? null} />
          <FeedSection givenName={myName ? givenName(myName) : undefined} />
        </main>

        {/* Remembrance */}
        <aside className="vf-home-rail">
          <div className="vf-rail-zone-label">· Remembrance</div>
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
          VietFam · Held in remembrance · MMXXVI · Your record, exportable always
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
          Privacy · Open data · TV · EN
        </span>
      </footer>
    </div>
  )
}
