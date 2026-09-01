'use client'

/**
 * The chi's face at the top of its room: the cover (set by its keeper), the
 * name, whose descendants these are, and the register line — seats and
 * memories. The family is named above it as the way back: a chi is one
 * branch of a house, never a house of its own.
 */

import Link from 'next/link'
import type { HouseSession } from '@/lib/auth/sessions'
import type { Branch } from '@/types/social'
import { mediaUrl } from '@/lib/api/social/media-url'
import { SectionMark } from '@/components/home/primitives'
import { t } from '@/lib/i18n'

const MONO_META = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 10,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: 'var(--vf-fg-3)',
} as const

export function ChiHeader({
  house,
  chi,
  anchorName,
}: {
  house: HouseSession
  chi: Branch
  anchorName: string
}) {
  const coverSrc = mediaUrl(chi.coverUrl)
  const facts = [
    t('Descendants of {name}', { name: anchorName }),
    t('{n} seats', { n: chi.peopleCount }),
    chi.postCount === 1 ? t('1 memory') : t('{n} memories', { n: chi.postCount }),
  ]

  return (
    <header style={{ borderBottom: '3px double var(--vf-border-rule)', paddingBottom: 18 }}>
      {coverSrc ? (
        <div
          style={{
            marginBottom: 16,
            borderRadius: 10,
            overflow: 'hidden',
            border: '1px solid var(--vf-border)',
          }}
        >
          {/* Decorative — the chi is named right below it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverSrc}
            alt=""
            style={{
              display: 'block',
              width: '100%',
              aspectRatio: '8 / 3',
              maxHeight: 280,
              objectFit: 'cover',
            }}
          />
        </div>
      ) : null}
      <div style={{ marginBottom: 8, display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <SectionMark>{t('Chi')}</SectionMark>
        <Link href={`/family/${house.id}`} style={{ ...MONO_META, textDecoration: 'none' }}>
          ← {house.label}
        </Link>
      </div>
      <h1 className="vf-display" style={{ fontSize: 40, margin: 0 }}>
        {chi.name}
      </h1>
      <div style={{ ...MONO_META, marginTop: 12 }}>{facts.join(' · ')}</div>
    </header>
  )
}
