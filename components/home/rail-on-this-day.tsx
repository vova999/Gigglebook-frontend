'use client'

/**
 * Rail · "On this day" — a polaroid from an earlier year (today's
 * month/day), via the Gramps wildcard date filter; design sample fallback.
 */

import { useOnThisDay } from '@/hooks/use-home-data'
import { HOME_FALLBACK } from '@/lib/api/social/mock-data'
import { PhotoBlock } from './primitives'

export function RailOnThisDay() {
  const { item } = useOnThisDay()

  const caption = item?.caption ?? HOME_FALLBACK.onThisDay.caption
  const metaLabel = item?.metaLabel ?? HOME_FALLBACK.onThisDay.metaLabel

  return (
    <div id="on-this-day" style={{ scrollMarginTop: '5.5rem' }}>
      <div
        style={{
          fontFamily: 'var(--vf-font-mono)',
          fontSize: 9,
          letterSpacing: '0.2em',
          color: 'var(--bronze-500)',
          textTransform: 'uppercase',
          marginBottom: 12,
        }}
      >
        · On this day
      </div>
      <div
        className="vf-polaroid"
        style={{
          padding: 8,
          boxShadow: '0 10px 22px rgba(58,48,36,0.08)',
          transform: 'rotate(-1.2deg)',
        }}
      >
        <PhotoBlock tone={HOME_FALLBACK.onThisDay.tone} height={120} />
        <div style={{ padding: '8px 4px 2px' }}>
          <div
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 13,
              color: 'var(--vf-fg-2)',
              lineHeight: 1.3,
            }}
          >
            {caption}
          </div>
          <div
            style={{
              fontFamily: 'var(--vf-font-mono)',
              fontSize: 9,
              letterSpacing: '0.14em',
              color: 'var(--vf-fg-4)',
              textTransform: 'uppercase',
              marginTop: 4,
            }}
          >
            {metaLabel}
          </div>
        </div>
      </div>
    </div>
  )
}
