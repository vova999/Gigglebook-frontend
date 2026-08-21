/**
 * The one line under a family's name on Home's "Your families" card.
 *
 * It answers, in this order: does this family need me (unread), when did it
 * last speak (its newest memory), or has nobody written anything yet. A
 * family that can't be reached says so — a quiet line must never stand in
 * for a missing one (the failure rule, docs/MULTI_TREE_DESIGN.md §5).
 *
 * Pure, so it can be tested without a feed; the card feeds it the caches
 * Home already holds.
 */

import { t } from '@/lib/i18n/translate'
import { whenLabel } from './social-labels'

export type FamilyFeedStatus = 'loading' | 'error' | 'ready'

export interface FamilyActivity {
  /** Unread notifications in this family, fetched with its own token. */
  unread: number
  /** ISO time of the family's newest memory; null when nothing is written. */
  lastPostAt: string | null
  status: FamilyFeedStatus
}

/** The newest `createdAt` in a feed page, whatever order the server sent. */
export function newestPostAt(posts: ReadonlyArray<{ createdAt: string }>): string | null {
  let newest: string | null = null
  let newestMs = -Infinity
  for (const post of posts) {
    const ms = Date.parse(post.createdAt)
    if (Number.isNaN(ms) || ms <= newestMs) continue
    newestMs = ms
    newest = post.createdAt
  }
  return newest
}

/** "2 new · last memory 3 days ago", "nothing written yet", "can't be reached". */
export function familyActivityLabel(activity: FamilyActivity, now: Date = new Date()): string {
  if (activity.status === 'error') return t("can't be reached")
  if (activity.status === 'loading') return '…'

  const parts: string[] = []
  if (activity.unread > 0) {
    parts.push(activity.unread === 1 ? t('1 new') : t('{n} new', { n: activity.unread }))
  }
  if (activity.lastPostAt) {
    parts.push(t('last memory {when}', { when: whenLabel(activity.lastPostAt, now) }))
  } else if (parts.length === 0) {
    parts.push(t('nothing written yet'))
  }
  return parts.join(' · ')
}
