'use client'

/**
 * Lịch giỗ — the year of remembrance, across every house you belong to,
 * grouped by month. The digital version of the paper giỗ list families keep;
 * the print button gives it back as paper.
 */

import '@/app/vietfam.css'
import Link from 'next/link'
import { useMergedGio } from '@/hooks/use-merged-gio'
import { useCrossHouseNav } from '@/hooks/use-houses'
import { calendarTag, ordinal } from '@/lib/home/gio'
import type { MergedGioEntry } from '@/lib/home/merged-gio'
import { SectionMark } from '@/components/home/primitives'
import { getLocale, LOCALE_TAGS, t } from '@/lib/i18n'

/** "August 2026" · "tháng 8 năm 2026" — the month heading, per language. */
function monthHeading(date: Date): string {
  return date.toLocaleDateString(LOCALE_TAGS[getLocale()], { month: 'long', year: 'numeric' })
}

function groupByMonth(entries: MergedGioEntry[]): Map<string, MergedGioEntry[]> {
  const groups = new Map<string, MergedGioEntry[]>()
  for (const entry of entries) {
    const key = `${entry.nextDate.getFullYear()}-${entry.nextDate.getMonth()}`
    const bucket = groups.get(key)
    if (bucket) bucket.push(entry)
    else groups.set(key, [entry])
  }
  return groups
}

export default function LichGioPage() {
  // A rolling year: every giỗ in the next 366 days, all houses merged.
  const { entries, unreachable, isLoading, multiHouse } = useMergedGio(366)
  const goToHouse = useCrossHouseNav()
  const groups = groupByMonth(entries)

  return (
    <div className="vietfam" style={{ maxWidth: 720, margin: '0 auto' }}>
      {/* Print: just the list — no app chrome, no rail. */}
      <style>{`
        @media print {
          header, nav, aside, .vf-no-print { display: none !important; }
          body { background: #fff !important; }
          .vf-lichgio-month { break-inside: avoid; }
        }
      `}</style>

      <div
        className="vf-no-print"
        style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}
      >
        <SectionMark>{t('Lịch giỗ')}</SectionMark>
        <button
          type="button"
          className="vf-btn vf-btn-secondary"
          style={{ fontSize: 12, padding: '7px 12px' }}
          onClick={() => window.print()}
        >
          {t('Print this list')}
        </button>
      </div>

      <h1 className="vf-display" style={{ fontSize: 38, margin: '8px 0 6px' }}>
        {t('The year of remembrance.')}
      </h1>
      <p
        style={{
          fontFamily: 'var(--vf-font-display)',
          fontStyle: 'italic',
          fontSize: 15,
          color: 'var(--vf-fg-3)',
          margin: '0 0 28px',
        }}
      >
        {t('Every giỗ in the twelve months ahead')}
        {multiHouse ? t(', across all of your families') : ''} {t('— lunar dates, kept on solar paper.')}
      </p>

      {isLoading && entries.length === 0 ? (
        <div
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            color: 'var(--vf-fg-3)',
          }}
        >
          {t('Reading the record…')}
        </div>
      ) : null}

      {[...groups.entries()].map(([key, monthEntries]) => {
        const first = monthEntries[0]!.nextDate
        return (
          <section key={key} className="vf-lichgio-month" style={{ marginBottom: 26 }}>
            <div
              style={{
                fontFamily: 'var(--vf-font-mono)',
                fontSize: 10,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: 'var(--bronze-500)',
                borderBottom: '1px solid var(--vf-border-strong)',
                paddingBottom: 6,
                marginBottom: 4,
              }}
            >
              {monthHeading(first)}
            </div>
            {monthEntries.map((entry) => (
              <Link
                key={`${entry.houseId}-${entry.personHandle}`}
                href={`/people/${entry.personHandle}`}
                onClick={(e) => {
                  e.preventDefault()
                  goToHouse(entry.houseId, `/people/${entry.personHandle}`)
                }}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '40px 1fr auto',
                  gap: 14,
                  alignItems: 'baseline',
                  padding: '10px 0',
                  borderBottom: '1px dotted var(--vf-border)',
                  textDecoration: 'none',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--vf-font-display)',
                    fontStyle: 'italic',
                    fontSize: 22,
                    color: 'var(--lacquer-600)',
                    textAlign: 'center',
                  }}
                >
                  {entry.nextDate.getDate()}
                </span>
                <span style={{ minWidth: 0 }}>
                  <span
                    style={{
                      display: 'block',
                      fontFamily: 'var(--vf-font-display)',
                      fontWeight: 500,
                      fontSize: 15,
                      color: 'var(--vf-fg-1)',
                    }}
                  >
                    {entry.name}
                  </span>
                  <span
                    style={{
                      display: 'block',
                      fontFamily: 'var(--vf-font-mono)',
                      fontSize: 9,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--vf-fg-3)',
                      marginTop: 2,
                    }}
                  >
                    {[
                      `${ordinal(entry.nth)} remembrance`,
                      calendarTag(entry),
                      multiHouse ? entry.houseLabel : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <span
                  style={{
                    fontFamily: 'var(--vf-font-mono)',
                    fontSize: 9,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'var(--vf-fg-4)',
                  }}
                >
                  {entry.daysUntil === 0 ? t('today') : t('in {n}d', { n: entry.daysUntil })}
                </span>
              </Link>
            ))}
          </section>
        )
      })}

      {entries.length === 0 && !isLoading ? (
        <div
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            color: 'var(--vf-fg-3)',
          }}
        >
          {t('No dated remembrances in the record yet — death dates in the gia phả appear here.')}
        </div>
      ) : null}

      {unreachable.map((house) => (
        <div
          key={house.houseId}
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 10,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--lacquer-600)',
            padding: '12px 0',
          }}
        >
          {t('{family} could not be reached — its giỗ are missing from this list.', {
            family: house.label,
          })}{' '}
          <Link href="/login?add=1" style={{ color: 'var(--lacquer-600)' }}>
            {t('Sign in again')}
          </Link>
        </div>
      ))}
    </div>
  )
}
