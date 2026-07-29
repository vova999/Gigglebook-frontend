'use client'

/**
 * Rail · "Giỗ · ahead" — the next remembrances. Real solar anniversaries
 * when the tree has death dates; design sample otherwise.
 */

import Link from 'next/link'
import { useGioCandidates } from '@/hooks/use-home-data'
import { monthTag, ordinal } from '@/lib/home/gio'
import { HOME_FALLBACK } from '@/lib/api/social/mock-data'

interface Row {
  day: string
  month: string
  who: string
  detail: string
  href?: string
}

export function RailGioAhead() {
  const { candidates, isLoading } = useGioCandidates(120)

  const rows: Row[] =
    candidates.length > 0
      ? candidates.slice(0, 3).map((candidate) => ({
          day: String(candidate.nextDate.getDate()).padStart(2, '0'),
          month: monthTag(candidate.nextDate),
          who: candidate.name,
          detail: `${ordinal(candidate.nth)} · in ${candidate.daysUntil}d`,
          href: `/people/${candidate.personHandle}`,
        }))
      : isLoading
        ? []
        : HOME_FALLBACK.gioAhead

  return (
    <div
      id="gio-ahead"
      style={{
        background: '#fff',
        border: '1px solid var(--vf-border)',
        borderRadius: 10,
        padding: 16,
        boxShadow: 'var(--vf-shadow-xs)',
        scrollMarginTop: '5.5rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <span
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 9,
            letterSpacing: '0.2em',
            color: 'var(--bronze-500)',
            textTransform: 'uppercase',
          }}
        >
          Giỗ · ahead
        </span>
        <Link href="/events" style={{ fontSize: 11, color: 'var(--vf-fg-3)' }}>
          full →
        </Link>
      </div>
      {rows.map((row, index) => {
        const inner = (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '44px 1fr',
              gap: 12,
              alignItems: 'center',
              padding: '12px 0',
              borderTop: index === 0 ? 'none' : '1px dotted var(--vf-border)',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontFamily: 'var(--vf-font-display)',
                  fontStyle: 'italic',
                  fontSize: 24,
                  color: index === 0 ? 'var(--lacquer-600)' : 'var(--bronze-500)',
                  fontWeight: 500,
                  lineHeight: 1,
                }}
              >
                {row.day}
              </div>
              <div
                style={{
                  fontFamily: 'var(--vf-font-mono)',
                  fontSize: 8,
                  color: 'var(--vf-fg-3)',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  marginTop: 2,
                }}
              >
                {row.month}
              </div>
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: 'var(--vf-font-display)',
                  fontWeight: 500,
                  fontSize: 14,
                  color: 'var(--vf-fg-1)',
                  lineHeight: 1.2,
                }}
              >
                {row.who}
              </div>
              <div
                style={{
                  fontFamily: 'var(--vf-font-mono)',
                  fontSize: 9,
                  letterSpacing: '0.12em',
                  color: 'var(--vf-fg-3)',
                  textTransform: 'uppercase',
                  marginTop: 2,
                }}
              >
                {row.detail}
              </div>
            </div>
          </div>
        )
        return row.href ? (
          <Link
            key={`${row.who}-${index}`}
            href={row.href}
            style={{ textDecoration: 'none', display: 'block' }}
          >
            {inner}
          </Link>
        ) : (
          <div key={`${row.who}-${index}`}>{inner}</div>
        )
      })}
      {rows.length === 0 ? (
        <div
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 13,
            color: 'var(--vf-fg-3)',
            padding: '8px 0',
          }}
        >
          Reading the record…
        </div>
      ) : null}
    </div>
  )
}
