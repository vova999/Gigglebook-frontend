'use client'

/**
 * Rail · "On this day" — what the record says happened on today's month/day
 * in an earlier year, via the Gramps wildcard date filter.
 *
 * Three states, and only one of them is a photograph:
 *  · the day has a subject whose portrait the tree holds → a polaroid;
 *  · the day is in the record but nobody's face is → the line alone, on
 *    paper, with no empty frame around it;
 *  · the record has nothing for today → we say so.
 *
 * What it never does is invent a day. A gradient rectangle where a family
 * photo should be, over a caption about a graduation that never happened, is
 * the single most fabricated-looking thing a genealogy app can print.
 */

import Link from 'next/link'
import { mediaApi } from '@/lib/api/media'
import { useOnThisDay } from '@/hooks/use-home-data'
import { getLocale, LOCALE_TAGS, t } from '@/lib/i18n'

const LABEL_STYLE = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 9,
  letterSpacing: '0.2em',
  color: 'var(--bronze-500)',
  textTransform: 'uppercase',
  marginBottom: 12,
} as const

const CAPTION_STYLE = {
  fontFamily: 'var(--vf-font-display)',
  fontStyle: 'italic',
  fontSize: 13,
  color: 'var(--vf-fg-2)',
  lineHeight: 1.3,
} as const

const META_STYLE = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 9,
  letterSpacing: '0.14em',
  color: 'var(--vf-fg-4)',
  textTransform: 'uppercase',
  marginTop: 4,
} as const

function todayLabel(): string {
  return new Date().toLocaleDateString(LOCALE_TAGS[getLocale()], {
    day: 'numeric',
    month: 'long',
  })
}

export function RailOnThisDay() {
  const { item, isLoading } = useOnThisDay()

  const photo = item?.portrait
    ? mediaApi.getMediaThumbnailUrl(item.portrait.handle, 400, item.portrait.rect)
    : null

  let body
  if (isLoading) {
    body = (
      <div style={{ ...CAPTION_STYLE, color: 'var(--vf-fg-3)' }}>{t('Reading the record…')}</div>
    )
  } else if (!item) {
    body = (
      <div>
        <div style={{ ...CAPTION_STYLE, color: 'var(--vf-fg-3)' }}>
          {t('Nothing in the record for {date} — not yet.', { date: todayLabel() })}
        </div>
        <Link href="/events/new" style={{ ...META_STYLE, display: 'block', color: 'var(--bronze-500)', textDecoration: 'none' }}>
          {t('· Add a date you know')}
        </Link>
      </div>
    )
  } else {
    const caption = (
      <div style={{ padding: photo ? '8px 4px 2px' : 0 }}>
        <div style={CAPTION_STYLE}>{item.caption}</div>
        <div style={META_STYLE}>{item.metaLabel}</div>
      </div>
    )
    const framed = photo ? (
      <div
        className="vf-polaroid"
        style={{ padding: 8, boxShadow: '0 10px 22px rgba(58,48,36,0.08)', transform: 'rotate(-1.2deg)' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo}
          alt=""
          style={{
            display: 'block',
            width: '100%',
            height: 120,
            objectFit: 'cover',
            borderRadius: 2,
            filter: 'sepia(0.24) saturate(0.92)',
          }}
        />
        {caption}
      </div>
    ) : (
      caption
    )
    body = item.personHandle ? (
      <Link href={`/people/${item.personHandle}`} style={{ textDecoration: 'none', display: 'block' }}>
        {framed}
      </Link>
    ) : (
      framed
    )
  }

  return (
    <div id="on-this-day" style={{ scrollMarginTop: '5.5rem' }}>
      <div style={LABEL_STYLE}>{t('· On this day')}</div>
      {body}
    </div>
  )
}
