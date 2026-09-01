'use client'

/**
 * Rail · "Giỗ · ahead" scoped to ONE family — the remembrances approaching
 * in this house alone. Home's rail merges every family; here you are
 * standing in one, so only its names belong. Rows are doorways to the
 * person, switching into this family first when it isn't the active one.
 *
 * The failure rule holds at this scale too: if this house can't be reached,
 * the card says so — it never quietly shows nothing.
 *
 * A chi's room narrows it further with `seats`: only the people the chi
 * seats — its ancestor and their line — so a branch remembers its own.
 */

import Link from 'next/link'
import { useMergedGio } from '@/hooks/use-merged-gio'
import { useCrossHouseNav, useHouses } from '@/hooks/use-houses'
import { calendarTag, monthTag, ordinal } from '@/lib/home/gio'
import { t } from '@/lib/i18n'

export function FamilyGio({
  houseId,
  seats,
  label,
}: {
  houseId: string
  /** Only these people (a chi's seats); everyone in the house when omitted. */
  seats?: readonly string[]
  label?: string
}) {
  const { entries, unreachable, isLoading } = useMergedGio(120)
  const { activeId } = useHouses()
  const goToHouse = useCrossHouseNav()

  const seated = seats ? new Set(seats) : null
  const mine = entries
    .filter((entry) => entry.houseId === houseId && (!seated || seated.has(entry.personHandle)))
    .slice(0, 3)
  const cannotReach = unreachable.some((house) => house.houseId === houseId)
  const crossHouse = houseId !== activeId

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid var(--vf-border)',
        borderRadius: 10,
        padding: 16,
        boxShadow: 'var(--vf-shadow-xs)',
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
          {label ?? t('Giỗ · ahead')}
        </span>
        <Link href="/lich-gio" style={{ fontSize: 11, color: 'var(--vf-fg-3)' }}>
          {t('full →')}
        </Link>
      </div>

      {mine.map((entry, index) => {
        const href = `/people/${entry.personHandle}`
        return (
          <Link
            key={`${entry.personHandle}-${index}`}
            href={href}
            style={{ textDecoration: 'none', display: 'block' }}
            onClick={(e) => {
              // Their record lives in this family's tree — step in first.
              if (crossHouse) {
                e.preventDefault()
                goToHouse(houseId, href)
              }
            }}
          >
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
                  {String(entry.nextDate.getDate()).padStart(2, '0')}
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
                  {monthTag(entry.nextDate)}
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
                  {entry.name}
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
                  {[
                    ordinal(entry.nth),
                    calendarTag(entry),
                    entry.daysUntil === 0 ? t('today') : t('in {n}d', { n: entry.daysUntil }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
            </div>
          </Link>
        )
      })}

      {mine.length === 0 && !cannotReach ? (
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
          {isLoading
            ? t('Reading the record…')
            : seated
              ? t('No remembrance in this chi for the next four months.')
              : t('No remembrance in this family for the next four months. A giỗ appears here once a death date is in the record.')}
        </div>
      ) : null}

      {cannotReach ? (
        <div
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 9,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--lacquer-600)',
            padding: '10px 0 2px',
          }}
        >
          {t("can't be reached")} ·{' '}
          <Link href="/login?add=1" style={{ color: 'var(--lacquer-600)' }}>
            {t('sign in again')}
          </Link>
        </div>
      ) : null}
    </div>
  )
}
