'use client'

/**
 * Rail · "Your families" — the doorway to each family's own page.
 *
 * Home is the merged stream: every family at once. A family's page is the
 * single-family room — who is in it, your place in its tree, the invite,
 * its memories alone. Every network that merges feeds keeps the rooms one
 * glance from the stream (Facebook's groups and Reddit's communities in the
 * sidebar, Discord's server rail). Before this card the only way in from
 * Home was the small house tag on whichever post happened to be on screen —
 * and a member of one family, with nothing to compare that tag against,
 * had no visible way in at all.
 *
 * A list of places to VISIT, not a selector. Visiting never switches the
 * active context (lib/family-scope.ts), so the active family is not marked
 * here: on a merged page it is not a property of what you're looking at.
 *
 * The line under each name is metadata only — the unread count and the time
 * of the newest memory — read from caches Home already fills (the merged
 * feed, the switcher's badges). Nothing extra crosses a house boundary.
 */

import Link from 'next/link'
import { ChevronRight, Plus } from 'lucide-react'
import { useHouses, useHouseUnread } from '@/hooks/use-houses'
import { useHouseBranches } from '@/hooks/use-branches'
import { useHouseFeed } from '@/hooks/use-merged-feed'
import { familyActivityLabel, newestPostAt } from '@/lib/home/family-activity'
import type { HouseSession } from '@/lib/auth/sessions'
import { GradientAvatar } from './primitives'
import { t } from '@/lib/i18n'

const CARD_STYLE = {
  background: '#fff',
  border: '1px solid var(--vf-border)',
  borderRadius: 10,
  padding: '6px 16px 12px',
  boxShadow: 'var(--vf-shadow-xs)',
} as const

const NAME_STYLE = {
  fontFamily: 'var(--vf-font-display)',
  fontWeight: 500,
  fontSize: 14.5,
  color: 'var(--vf-fg-1)',
  lineHeight: 1.2,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
} as const

const META_STYLE = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 9,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  marginTop: 3,
  lineHeight: 1.5,
} as const

/** The chi of this family you belong to — its rooms, one glance below the door. */
function ChiRows({ house }: { house: HouseSession }) {
  const chi = (useHouseBranches(house.id).data ?? []).filter((b) => b.isMember)
  if (chi.length === 0) return null
  return (
    <div style={{ paddingLeft: 44, paddingBottom: 6 }}>
      {chi.map((b) => (
        <Link
          key={b.id}
          href={`/family/${house.id}/chi/${b.id}`}
          style={{
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'baseline',
            gap: 8,
            padding: '5px 0',
          }}
        >
          <span style={{ color: 'var(--vf-fg-4)', fontSize: 12 }}>›</span>
          <span style={{ ...NAME_STYLE, fontSize: 13 }}>{b.name}</span>
          <span
            style={{ ...META_STYLE, marginTop: 0, marginLeft: 'auto', color: 'var(--vf-fg-4)' }}
          >
            {t('{n} people', { n: b.peopleCount })}
          </span>
        </Link>
      ))}
    </div>
  )
}

function FamilyRow({ house, first }: { house: HouseSession; first: boolean }) {
  // Both hooks share their query keys with the bell and the merged feed, so
  // a row costs no request of its own.
  const unread = useHouseUnread(house).data ?? 0
  const feed = useHouseFeed(house.id)
  const activity = familyActivityLabel({
    unread,
    lastPostAt: newestPostAt(feed.posts),
    status: feed.isLoading ? 'loading' : feed.isError ? 'error' : 'ready',
  })
  const loud = feed.isError || unread > 0

  return (
    <>
      <Link
        href={`/family/${house.id}`}
        aria-label={t("Open {name}'s page", { name: house.label })}
        style={{ textDecoration: 'none', display: 'block' }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '32px minmax(0, 1fr) auto',
            gap: 12,
            alignItems: 'center',
            padding: '11px 0',
            borderTop: first ? 'none' : '1px dotted var(--vf-border)',
          }}
        >
          {/* The family's face: its initial on a colour that stays the same
            wherever the name appears — the same mark a member without a
            photo wears, so the list reads as people, not a file tree. */}
          <GradientAvatar size={32} name={house.label} />
          <div style={{ minWidth: 0 }}>
            <div style={NAME_STYLE}>{house.label}</div>
            <div style={{ ...META_STYLE, color: loud ? 'var(--lacquer-600)' : 'var(--vf-fg-3)' }}>
              {activity}
            </div>
          </div>
          {unread > 0 ? (
            <span
              style={{
                fontFamily: 'var(--vf-font-mono)',
                fontSize: 10,
                lineHeight: 1,
                padding: '3px 6px',
                borderRadius: 999,
                background: 'var(--lacquer-500)',
                color: '#fff',
              }}
            >
              {unread}
            </span>
          ) : (
            <ChevronRight className="h-4 w-4" style={{ color: 'var(--vf-fg-4)' }} />
          )}
        </div>
      </Link>
      <ChiRows house={house} />
    </>
  )
}

export function RailFamilies() {
  const { houses } = useHouses()
  if (houses.length === 0) return null

  return (
    <>
      <div className="vf-rail-zone-label">{t('· Your families')}</div>
      <div id="your-families" style={{ ...CARD_STYLE, scrollMarginTop: '5.5rem' }}>
        {houses.map((house, index) => (
          <FamilyRow key={house.id} house={house} first={index === 0} />
        ))}
        {/* The account home: restore a family, paste an invite, or found one
            — the same door the switcher opens. */}
        <Link
          href="/login"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            paddingTop: 10,
            borderTop: '1px dotted var(--vf-border)',
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 13,
            color: 'var(--vf-fg-3)',
            textDecoration: 'none',
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          {t('Add a family…')}
        </Link>
      </div>
    </>
  )
}
