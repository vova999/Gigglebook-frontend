'use client'

/**
 * "I · Remembrance approaching" — the altar card anchoring the day.
 * Uses a real giỗ candidate (solar anniversary derived from the tree's
 * death dates) when one exists; otherwise the design's sample remembrance.
 * Offerings + attendees come from the social API (mock until Phase 3).
 */

import { useState } from 'react'
import Link from 'next/link'
import { useGioAttendees, useGioOfferings } from '@/hooks/use-social'
import { calendarTag, ordinal, solarDateLabel, type GioCandidate } from '@/lib/home/gio'
import type { MergedGioEntry } from '@/lib/home/merged-gio'
import { getActiveHouse } from '@/lib/auth/sessions'
import { useCrossHouseNav } from '@/hooks/use-houses'
import { HOME_FALLBACK } from '@/lib/api/social/mock-data'
import { MiniPortrait, SectionMark } from './primitives'
import { ComposeDialog } from './compose-dialog'

const ATTENDEE_COLORS = ['#8a4a2a', '#a8b88a', '#d6a36b', '#c98a52', '#7a8e64']

interface AltarView {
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
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

function buildView(candidate: GioCandidate | null): AltarView {
  if (candidate) {
    const dateLabel = solarDateLabel(candidate.nextDate)
    return {
      portraitName: candidate.name,
      portraitKin: 'in remembrance',
      portraitYears: `–${candidate.deathY}`,
      // The lunar date ("15/8 ÂL") when we have one; an honest "solar"
      // marker on the rare fallback path.
      topRight: `· ${inDaysLabel(candidate.daysUntil)} · ${dateLabel} · ${calendarTag(candidate)} ·`,
      eyebrow: `Giỗ · ${candidate.name} · ${ordinal(candidate.nth)} remembrance`,
      headlinePre: 'On ',
      headlineEm: dateLabel,
      headlinePost: ', your family lights incense in remembrance.',
      narrative: `The ${ordinal(candidate.nth)} remembrance of ${candidate.name} is near. If you have a memory of them, this is a good week to put it down.`,
      primaryLabel: 'Add a memory',
      secondaryLabel: 'Visit their page',
      secondaryHref: `/people/${candidate.personHandle}`,
      offeringsHandle: candidate.personHandle,
      offeringsYear: candidate.nextDate.getFullYear(),
    }
  }

  const sample = HOME_FALLBACK.altar
  return {
    portraitName: sample.name,
    portraitKin: sample.kin,
    portraitYears: sample.years,
    topRight: `· In ${sample.daysUntil} days · ${sample.dateLabel} ·`,
    eyebrow: `Giỗ · ${sample.fullName} · ${ordinal(sample.nth)} remembrance`,
    headlinePre: 'On ',
    headlineEm: sample.headlineEm,
    headlinePost: ', your family lights incense for him.',
    narrative: sample.narrative,
    primaryLabel: 'Add a memory of him',
    secondaryLabel: 'Visit his page',
    secondaryHref: '/people',
    offeringsHandle: 'sample',
    offeringsYear: new Date().getFullYear(),
  }
}

export function AltarCard({ candidate }: { candidate: GioCandidate | MergedGioEntry | null }) {
  const view = buildView(candidate)
  // A giỗ from another of your houses: badge it, and make every doorway
  // switch into that family space first.
  const houseId = candidate && 'houseId' in candidate ? candidate.houseId : null
  const crossHouse = houseId !== null && houseId !== getActiveHouse()?.id
  const goToHouse = useCrossHouseNav()
  if (crossHouse && candidate && 'houseLabel' in candidate) {
    view.topRight = `${view.topRight} ${candidate.houseLabel} ·`
  }
  const offerings = useGioOfferings(view.offeringsHandle, view.offeringsYear)
  const attendees = useGioAttendees(view.offeringsHandle, view.offeringsYear)
  const [composeOpen, setComposeOpen] = useState(false)
  // "Add a memory" from the altar pre-tags the remembered person.
  const altarAbout = candidate
    ? { handle: candidate.personHandle, name: candidate.name }
    : undefined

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
        <SectionMark>Remembrance approaching</SectionMark>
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
              · In remembrance
            </span>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {ATTENDEE_COLORS.map((color, index) => (
                <span
                  key={color}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${color}, #3a2418)`,
                    border: '2px solid var(--paper-50)',
                    marginLeft: index === 0 ? 0 : -8,
                  }}
                />
              ))}
              <span style={{ marginLeft: 10, fontSize: 12, color: 'var(--vf-fg-3)' }}>
                {attendees.data?.label ?? '…'}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="vf-btn vf-btn-primary"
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
              What to bring →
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
                  {offering.state === 'open' ? '· you · open' : `· ${offering.whoLabel}`}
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
