/**
 * The little labels the social service hands us pre-written — "2w ago",
 * "Bà nội, Bố & 6 more" — rebuilt here so they can speak Vietnamese.
 *
 * The server composes them in English because it has no idea who is reading.
 * We do: every one of these arrives beside the raw material it was made from
 * (`createdAt`, `profiles` + `moreCount`), so the honest fix is to format on
 * this side rather than to ask the backend to guess a language per request.
 */

import { getLocale, LOCALE_TAGS } from '@/lib/i18n/locale'
import { t } from '@/lib/i18n/translate'
import type { SocialProfile } from '@/types/social'

/** "just now", "22h", "yesterday", "3 days ago", "2w ago", "19 Aug 2026". */
export function whenLabel(createdAt: string | undefined | null, now: Date = new Date()): string {
  if (!createdAt) return ''
  const created = new Date(createdAt)
  if (Number.isNaN(created.getTime())) return ''

  const seconds = (now.getTime() - created.getTime()) / 1000
  if (seconds < 90) return t('just now')

  const minutes = seconds / 60
  if (minutes < 60) return t('{n}m', { n: Math.floor(minutes) })

  const hours = minutes / 60
  if (hours < 24) return t('{n}h', { n: Math.floor(hours) })

  const days = Math.floor(hours / 24)
  if (days === 1) return t('yesterday')
  if (days < 7) return t('{n} days ago', { n: days })

  const weeks = Math.floor(days / 7)
  if (weeks < 5) return t('{n}w ago', { n: weeks })

  return created.toLocaleDateString(LOCALE_TAGS[getLocale()], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * "Bà nội, Bố, Anh Hùng & 6 more" — the names on a remembrance row.
 * Names themselves are whatever the family wrote; only the joining is ours.
 */
export function peopleLabel(
  profiles: SocialProfile[] | undefined,
  moreCount = 0,
  fallback = ''
): string {
  const names = (profiles ?? []).map((p) => p.kinLabel || p.displayName).filter(Boolean)
  if (!names.length) return fallback
  const joined = names.join(', ')
  return moreCount > 0 ? t('{names} & {n} more', { names: joined, n: moreCount }) : joined
}

/**
 * A kinship label as written by the family ("bà nội · Hà Nội") passes
 * through untouched; the one string the server invents — "that's you" —
 * gets translated, because a source-keyed dictionary leaves anything it
 * does not recognise exactly as it found it.
 */
export function kinLabel(label: string | undefined | null): string {
  return label ? t(label) : ''
}
