'use client'

/**
 * Rail · "Giỗ · ahead" — the next remembrances, merged across EVERY
 * signed-in house (lunar anniversaries mapped onto solar dates). Entries
 * from another house are badged and switch you into that family space.
 * A house we can't reach is announced, never silently dropped.
 */

import Link from 'next/link'
import { useMergedGio } from '@/hooks/use-merged-gio'
import { useCrossHouseNav } from '@/hooks/use-houses'
import { calendarTag, monthTag, ordinal } from '@/lib/home/gio'
import { t } from '@/lib/i18n'

interface Row {
  day: string
  month: string
  who: string
  detail: string
  href?: string
  houseId?: string
  crossHouse?: boolean
}

function lastSyncedLabel(ms: number | null): string {
  if (!ms) return t('never synced')
  const days = Math.floor((Date.now() - ms) / (24 * 60 * 60 * 1000))
  if (days <= 0) return t('last synced today')
  if (days === 1) return t('last synced yesterday')
  return t('last synced {n} days ago', { n: days })
}

export function RailGioAhead() {
  const { entries, unreachable, isLoading, activeId, multiHouse } = useMergedGio(120)
  const goToHouse = useCrossHouseNav()

  // Only real remembrances. A sample giỗ here would put a stranger's name
  // and a countdown on the family altar — the one invention this app must
  // never make.
  const rows: Row[] = entries.slice(0, 3).map((entry) => ({
    day: String(entry.nextDate.getDate()).padStart(2, '0'),
    month: monthTag(entry.nextDate),
    who: entry.name,
    detail: [
      ordinal(entry.nth),
      calendarTag(entry),
      multiHouse ? entry.houseLabel : null,
      entry.daysUntil === 0 ? t('today') : t('in {n}d', { n: entry.daysUntil }),
    ]
      .filter(Boolean)
      .join(' · '),
    href: `/people/${entry.personHandle}`,
    houseId: entry.houseId,
    crossHouse: entry.houseId !== activeId,
  }))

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
          {t('Giỗ · ahead')}
        </span>
        <Link href="/lich-gio" style={{ fontSize: 11, color: 'var(--vf-fg-3)' }}>
          {t('full →')}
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
            onClick={(e) => {
              // A giỗ in another house is a doorway: switch there first.
              if (row.crossHouse && row.houseId) {
                e.preventDefault()
                goToHouse(row.houseId, row.href as string)
              }
            }}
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
            lineHeight: 1.45,
          }}
        >
          {isLoading ? (
            t('Reading the record…')
          ) : (
            <>
              {t('No remembrance in the next four months. A giỗ appears here once a death date is in the record —')}{' '}
              <Link href="/people" style={{ color: 'var(--bronze-700)' }}>
                {t('add one')}
              </Link>
              .
            </>
          )}
        </div>
      ) : null}
      {/* Loud degradation: an unreachable house is named, never dropped. */}
      {unreachable.map((house) => (
        <div
          key={house.houseId}
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 9,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--lacquer-600)',
            padding: '10px 0 2px',
            borderTop: '1px dotted var(--vf-border)',
          }}
        >
          {house.label} · {lastSyncedLabel(house.lastSyncedAt)} ·{' '}
          <Link href="/login?add=1" style={{ color: 'var(--lacquer-600)' }}>
            {t('sign in again')}
          </Link>
        </div>
      ))}
    </div>
  )
}
