'use client'

/**
 * "I · Remembrance approaching" — the altar card anchoring the day.
 *
 * Everything on it is the family's own record: the giỗ is a solar
 * anniversary derived from a death date in the tree, the portrait is that
 * person's own photograph, and the faces under "in remembrance" are the
 * relatives who actually said they were coming.
 *
 * When no remembrance is approaching, it says so. It used to print a sample
 * ancestor — a name, a portrait, a 28th anniversary in nine days — which is
 * an invented death in the one place a family would never forgive one.
 */

import { useState } from 'react'
import Link from 'next/link'
import {
  useGioAttendees,
  useGioIncense,
  useGioOfferings,
  useLightIncense,
  usePersonMemories,
} from '@/hooks/use-social'
import { useHouseWall } from '@/hooks/use-merged-feed'
import { calendarTag, ordinal, solarDateLabel, type GioCandidate } from '@/lib/home/gio'
import type { MergedGioEntry } from '@/lib/home/merged-gio'
import { getActiveHouse } from '@/lib/auth/sessions'
import { useCrossHouseNav } from '@/hooks/use-houses'
import { useHousePortraitUrl } from '@/hooks/use-house-portrait'
import { GradientAvatar, MiniPortrait, SectionMark } from './primitives'
import { ComposeDialog } from './compose-dialog'
import { peopleLabel } from '@/lib/home/social-labels'
import { t } from '@/lib/i18n'

interface AltarView {
  isToday: boolean
  portraitName: string
  portraitKin: string
  portraitYears: string
  topRight: string
  eyebrow: string
  headlinePre: string
  headlineEm: string
  headlinePost: string
  narrative: string
  primaryLabel: string
  secondaryLabel: string
  secondaryHref: string
  offeringsHandle: string
  offeringsYear: number
}

function inDaysLabel(days: number): string {
  if (days === 0) return t('Today')
  if (days === 1) return t('Tomorrow')
  return t('In {days} days', { days })
}

function isSameLocalDay(iso: string, now: Date): boolean {
  const then = new Date(iso)
  return (
    then.getFullYear() === now.getFullYear() &&
    then.getMonth() === now.getMonth() &&
    then.getDate() === now.getDate()
  )
}

function buildView(candidate: GioCandidate): AltarView {
  const dateLabel = solarDateLabel(candidate.nextDate)
  const isToday = candidate.daysUntil === 0
  return {
    isToday,
    portraitName: candidate.name,
    portraitKin: t('in remembrance'),
    portraitYears: `–${candidate.deathY}`,
    // The lunar date ("15/8 ÂL") when we have one; an honest "solar"
    // marker on the rare fallback path.
    topRight: `· ${inDaysLabel(candidate.daysUntil)} · ${dateLabel} · ${calendarTag(candidate)} ·`,
    eyebrow: t('Giỗ · {name} · {nth} remembrance', {
      name: candidate.name,
      nth: ordinal(candidate.nth),
    }),
    // The headline is split so the name (or the date) can carry the
    // emphasis; each piece is its own phrase, and Vietnamese keeps the
    // same three-part shape.
    headlinePre: isToday ? t('Hôm nay là ngày giỗ của ') : t('On '),
    headlineEm: isToday ? candidate.name : dateLabel,
    headlinePost: isToday ? '.' : t(', your family lights incense in remembrance.'),
    narrative: isToday
      ? t(
          'The {nth} remembrance of {name}. Wherever you are, light a nén hương and sit with them for a moment.',
          { nth: ordinal(candidate.nth), name: candidate.name }
        )
      : t(
          'The {nth} remembrance of {name} is near. If you have a memory of them, this is a good week to put it down.',
          { nth: ordinal(candidate.nth), name: candidate.name }
        ),
    primaryLabel: t('Add a memory'),
    secondaryLabel: t('Visit their page'),
    secondaryHref: `/people/${candidate.personHandle}`,
    offeringsHandle: candidate.personHandle,
    offeringsYear: candidate.nextDate.getFullYear(),
  }
}

export function AltarCard({ candidate }: { candidate: GioCandidate | MergedGioEntry | null }) {
  const view = candidate ? buildView(candidate) : null
  // A giỗ from another of your houses: badge it, and make every doorway
  // switch into that family space first.
  const houseId = candidate && 'houseId' in candidate ? candidate.houseId : null
  const crossHouse = houseId !== null && houseId !== getActiveHouse()?.id
  const goToHouse = useCrossHouseNav()
  if (view && crossHouse && candidate && 'houseLabel' in candidate) {
    view.topRight = `${view.topRight} ${candidate.houseLabel} ·`
  }
  const offerings = useGioOfferings(view?.offeringsHandle ?? '', view?.offeringsYear ?? 0)
  const attendees = useGioAttendees(view?.offeringsHandle ?? '', view?.offeringsYear ?? 0)
  // Day-of only: the incense row and the photos from today's giỗ. The wall
  // read follows the candidate's house — a foreign giỗ uses that house's
  // token, exactly as its portrait does.
  const dayOfHandle = view?.isToday ? view.offeringsHandle : ''
  const incense = useGioIncense(houseId, dayOfHandle, view?.offeringsYear ?? 0)
  const lightIncense = useLightIncense()
  const localWall = usePersonMemories(crossHouse ? '' : dayOfHandle)
  const foreignWall = useHouseWall(crossHouse && dayOfHandle ? houseId : null, dayOfHandle)
  const today = new Date()
  const gioPhotos = ((crossHouse ? foreignWall.data : localWall.data) ?? []).filter(
    (post) => post.photo?.src && isSameLocalDay(post.createdAt, today)
  )
  // Their own face, from their own family's server — the altar is the last
  // place to accept a silhouette we didn't have to use.
  const portraitUrl = useHousePortraitUrl(candidate?.portrait, houseId)
  const [composeOpen, setComposeOpen] = useState(false)
  // "Add a memory" from the altar pre-tags the remembered person.
  const altarAbout = candidate
    ? { handle: candidate.personHandle, name: candidate.name }
    : undefined

  if (!view) {
    return <QuietAltar composeOpen={composeOpen} setComposeOpen={setComposeOpen} />
  }

  return (
    <section
      style={{
        position: 'relative',
        background: 'var(--paper-50)',
        border: '1px solid var(--vf-border-strong)',
        borderRadius: 12,
        padding: '28px 32px 26px',
        overflow: 'hidden',
      }}
    >
      {/* Soft jade glow bottom-right */}
      <div
        style={{
          position: 'absolute',
          right: -120,
          bottom: -120,
          width: 320,
          height: 320,
          background: 'radial-gradient(circle, rgba(60,107,83,0.12) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      {/* Lacquer hairline top */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 2,
          background: 'linear-gradient(90deg, var(--lacquer-500) 0%, transparent 60%)',
        }}
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginBottom: 18,
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <SectionMark color={view.isToday ? 'var(--lacquer-600)' : undefined}>
          {view.isToday ? t('Ngày giỗ · today') : t('Remembrance approaching')}
        </SectionMark>
        <span
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 10,
            letterSpacing: '0.18em',
            color: 'var(--lacquer-600)',
            textTransform: 'uppercase',
          }}
        >
          {view.topRight}
        </span>
      </div>

      <div className="vf-altar-grid">
        <div className="vf-altar-portrait" style={{ transform: 'rotate(-1.5deg)' }}>
          <MiniPortrait
            name={view.portraitName}
            kin={view.portraitKin}
            years={view.portraitYears}
            src={portraitUrl ?? undefined}
            width="100%"
            sepia={0.4}
          />
        </div>

        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'var(--vf-font-mono)',
              fontSize: 9,
              letterSpacing: '0.18em',
              color: 'var(--bronze-500)',
              textTransform: 'uppercase',
              marginBottom: 6,
            }}
          >
            {view.eyebrow}
          </div>
          <h2
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontWeight: 500,
              fontSize: 30,
              lineHeight: 1.1,
              color: 'var(--vf-fg-1)',
              letterSpacing: '-0.01em',
              margin: '0 0 8px',
            }}
          >
            {view.headlinePre}
            <em style={{ color: 'var(--lacquer-600)' }}>{view.headlineEm}</em>
            {view.headlinePost}
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.6,
              color: 'var(--vf-fg-2)',
              margin: '0 0 18px',
              maxWidth: 440,
            }}
          >
            {view.narrative}
          </p>

          {/* Day of: who lit a nén hương, wherever they are */}
          {view.isToday ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                marginBottom: 16,
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--vf-font-mono)',
                  fontSize: 9,
                  letterSpacing: '0.18em',
                  color: 'var(--lacquer-500)',
                  textTransform: 'uppercase',
                }}
              >
                {t('· Lit incense today')}
              </span>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {(incense.data?.profiles ?? []).map((profile, index) => (
                  <GradientAvatar
                    key={profile.id}
                    size={26}
                    mine={profile.isMe}
                    name={profile.displayName}
                    src={profile.avatarUrl}
                    style={{
                      border: '2px solid var(--paper-50)',
                      marginLeft: index === 0 ? 0 : -8,
                    }}
                  />
                ))}
                <span
                  style={{
                    marginLeft: incense.data?.profiles?.length ? 10 : 0,
                    fontSize: 12,
                    color: 'var(--vf-fg-3)',
                    fontFamily: incense.data?.profiles?.length ? undefined : 'var(--vf-font-display)',
                    fontStyle: incense.data?.profiles?.length ? undefined : 'italic',
                  }}
                >
                  {incense.isLoading
                    ? '…'
                    : peopleLabel(
                        incense.data?.profiles,
                        incense.data?.moreCount,
                        t('be the first to light one')
                      )}
                </span>
              </div>
            </div>
          ) : null}

          {/* Day of: photos from the gathering, deposited on their wall */}
          {view.isToday && gioPhotos.length ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                marginBottom: 16,
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--vf-font-mono)',
                  fontSize: 9,
                  letterSpacing: '0.18em',
                  color: 'var(--lacquer-500)',
                  textTransform: 'uppercase',
                }}
              >
                {t("· From today's giỗ")}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                {gioPhotos.slice(0, 6).map((post) => (
                  <Link
                    key={post.id}
                    href={view.secondaryHref}
                    onClick={(e) => {
                      if (crossHouse && houseId) {
                        e.preventDefault()
                        goToHouse(houseId, view.secondaryHref)
                      }
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.photo!.src}
                      alt={post.photo?.caption ?? t('From the giỗ')}
                      style={{
                        width: 56,
                        height: 56,
                        objectFit: 'cover',
                        borderRadius: 8,
                        border: '1px solid var(--vf-border-strong)',
                        display: 'block',
                      }}
                    />
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {/* Coming */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              marginBottom: 16,
              flexWrap: 'wrap',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--vf-font-mono)',
                fontSize: 9,
                letterSpacing: '0.18em',
                color: 'var(--vf-fg-3)',
                textTransform: 'uppercase',
              }}
            >
              {t('· In remembrance')}
            </span>
            {/* Real faces, or none. A row of decorative circles reads as a
                family already gathered, which is a promise the record has
                not made. */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {(attendees.data?.profiles ?? []).map((profile, index) => (
                <GradientAvatar
                  key={profile.id}
                  size={26}
                  mine={profile.isMe}
                  name={profile.displayName}
                  src={profile.avatarUrl}
                  style={{
                    border: '2px solid var(--paper-50)',
                    marginLeft: index === 0 ? 0 : -8,
                  }}
                />
              ))}
              <span
                style={{
                  marginLeft: attendees.data?.profiles?.length ? 10 : 0,
                  fontSize: 12,
                  color: 'var(--vf-fg-3)',
                  fontFamily: attendees.data?.profiles?.length ? undefined : 'var(--vf-font-display)',
                  fontStyle: attendees.data?.profiles?.length ? undefined : 'italic',
                }}
              >
                {attendees.isLoading
                  ? '…'
                  : peopleLabel(
                      attendees.data?.profiles,
                      attendees.data?.moreCount,
                      t('nobody has said yet')
                    )}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {view.isToday ? (
              <button
                type="button"
                className="vf-btn vf-btn-primary"
                style={{ fontSize: 13, padding: '10px 14px' }}
                aria-pressed={Boolean(incense.data?.mine)}
                onClick={() =>
                  lightIncense.mutate({
                    houseId,
                    handle: view.offeringsHandle,
                    year: view.offeringsYear,
                    lit: !incense.data?.mine,
                  })
                }
              >
                {incense.data?.mine ? t('Đã thắp hương') : t('Thắp một nén hương')}
              </button>
            ) : null}
            <button
              type="button"
              className={view.isToday ? 'vf-btn vf-btn-secondary' : 'vf-btn vf-btn-primary'}
              style={{ fontSize: 13, padding: '10px 14px' }}
              onClick={() => setComposeOpen(true)}
            >
              {view.primaryLabel}
            </button>
            <Link
              href={view.secondaryHref}
              className="vf-btn vf-btn-secondary"
              style={{ fontSize: 13, padding: '10px 14px' }}
              onClick={(e) => {
                if (crossHouse && houseId) {
                  e.preventDefault()
                  goToHouse(houseId, view.secondaryHref)
                }
              }}
            >
              {view.secondaryLabel}
            </Link>
            <a
              href="#altar-offerings"
              className="vf-btn vf-btn-ghost"
              style={{ fontSize: 13, padding: '10px 12px' }}
            >
              {t('What to bring →')}
            </a>
          </div>

          {/* What's being brought */}
          <div className="vf-offerings" id="altar-offerings">
            {(offerings.data ?? []).map((offering) => (
              <div
                key={offering.id}
                style={{
                  padding: '10px 0',
                  borderTop: '1px dotted var(--vf-border)',
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--vf-font-mono)',
                    fontSize: 9,
                    letterSpacing: '0.16em',
                    color:
                      offering.state === 'open' ? 'var(--lacquer-500)' : 'var(--bronze-500)',
                    textTransform: 'uppercase',
                    marginBottom: 4,
                  }}
                >
                  {offering.state === 'open' ? t('· you · open') : `· ${offering.whoLabel}`}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--vf-font-display)',
                    fontWeight: 500,
                    fontSize: 14.5,
                    color: 'var(--vf-fg-1)',
                    lineHeight: 1.2,
                    fontStyle: offering.state === 'open' ? 'italic' : 'normal',
                  }}
                >
                  {offering.item}
                </div>
                <div style={{ fontSize: 11, color: 'var(--vf-fg-3)', marginTop: 3 }}>
                  {offering.note}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ComposeDialog open={composeOpen} onOpenChange={setComposeOpen} about={altarAbout} />
    </section>
  )
}

/**
 * The altar with nothing on it yet: no giỗ within the horizon, in any of
 * your families.
 *
 * It keeps the card's shape and its warmth — this is the top of the home
 * page — but names the reason and offers the two things that would fill it:
 * a death date in the record, or a memory written now. It does not borrow
 * somebody else's ancestor to look furnished.
 */
function QuietAltar({
  composeOpen,
  setComposeOpen,
}: {
  composeOpen: boolean
  setComposeOpen: (open: boolean) => void
}) {
  return (
    <section
      style={{
        position: 'relative',
        background: 'var(--paper-50)',
        border: '1px solid var(--vf-border-strong)',
        borderRadius: 12,
        padding: '28px 32px 26px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          right: -120,
          bottom: -120,
          width: 320,
          height: 320,
          background: 'radial-gradient(circle, rgba(60,107,83,0.12) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 2,
          background: 'linear-gradient(90deg, var(--bronze-300) 0%, transparent 60%)',
        }}
      />

      <SectionMark>{t('Remembrance')}</SectionMark>
      <h2
        style={{
          fontFamily: 'var(--vf-font-display)',
          fontWeight: 500,
          fontSize: 30,
          lineHeight: 1.1,
          color: 'var(--vf-fg-1)',
          letterSpacing: '-0.01em',
          margin: '14px 0 8px',
          maxWidth: 520,
        }}
      >
        {t('No giỗ is near —')} <em style={{ color: 'var(--bronze-700)' }}>{t('an ordinary week')}</em>.
      </h2>
      <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--vf-fg-2)', margin: '0 0 18px', maxWidth: 460 }}>
        {t('Remembrances appear here on their own, counted from the death dates in your record. Until one is near, the good week to write something down is any week.')}
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="vf-btn vf-btn-primary"
          style={{ fontSize: 13, padding: '10px 14px' }}
          onClick={() => setComposeOpen(true)}
        >
          {t('Share a memory')}
        </button>
        <Link
          href="/lich-gio"
          className="vf-btn vf-btn-secondary"
          style={{ fontSize: 13, padding: '10px 14px' }}
        >
          {t('Open the remembrance calendar')}
        </Link>
      </div>

      <ComposeDialog open={composeOpen} onOpenChange={setComposeOpen} />
    </section>
  )
}
