'use client'

/**
 * A threaded reply line. (The post header and compose chips moved into the
 * adaptive MemoryCard / composer when the three post types were merged.)
 */

import type { ReactionKind, Reply } from '@/types/social'
import { MemberFace } from './member-face'
import { PersonNameLink } from './person-name-link'
import { ReactionRow } from './reaction-row'
import { kinLabel, whenLabel } from '@/lib/home/social-labels'

export function FeedReply({
  reply,
  seed = 0,
  houseId,
  onToggleReaction,
}: {
  reply: Reply
  seed?: number
  /** The house this thread lives in — whose tree holds the replier's face. */
  houseId?: string
  /** Provided by the card so the house fork lives in one place. */
  onToggleReaction?: (kind: ReactionKind, on: boolean) => void
}) {
  return (
    <div style={{ display: 'flex', gap: 10, padding: '8px 0', alignItems: 'flex-start' }}>
      <MemberFace
        profile={reply.author}
        houseId={houseId}
        size={22}
        seed={seed}
        style={{ marginTop: 2 }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 1 }}>
          <PersonNameLink
            handle={reply.author.personHandle}
            houseId={houseId}
            style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--vf-fg-1)' }}
          >
            {reply.author.displayName}
          </PersonNameLink>
          <span
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 11,
              color: 'var(--vf-fg-3)',
            }}
          >
            {kinLabel(reply.author.kinLabel)}
          </span>
          <span style={{ fontSize: 11, color: 'var(--vf-fg-4)', marginLeft: 'auto' }}>
            {whenLabel(reply.createdAt) || reply.whenLabel}
          </span>
        </div>
        <div style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--vf-fg-2)' }}>{reply.body}</div>
        {onToggleReaction ? (
          <div style={{ marginTop: 4 }}>
            <ReactionRow compact reactions={reply.reactions} onToggle={onToggleReaction} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
