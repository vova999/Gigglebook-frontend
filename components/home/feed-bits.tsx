'use client'

/**
 * A threaded reply line. (The post header and compose chips moved into the
 * adaptive MemoryCard / composer when the three post types were merged.)
 */

import type { Reply } from '@/types/social'
import { GradientAvatar } from './primitives'

export function FeedReply({ reply, seed = 0 }: { reply: Reply; seed?: number }) {
  const mine = reply.author.isMe
  return (
    <div style={{ display: 'flex', gap: 10, padding: '8px 0', alignItems: 'flex-start' }}>
      <GradientAvatar
        size={22}
        mine={mine}
        seed={seed}
        src={reply.author.avatarUrl}
        style={{ marginTop: 2 }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 1 }}>
          <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--vf-fg-1)' }}>
            {reply.author.displayName}
          </span>
          <span
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 11,
              color: 'var(--vf-fg-3)',
            }}
          >
            {reply.author.kinLabel}
          </span>
          <span style={{ fontSize: 11, color: 'var(--vf-fg-4)', marginLeft: 'auto' }}>
            {reply.whenLabel}
          </span>
        </div>
        <div style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--vf-fg-2)' }}>{reply.body}</div>
      </div>
    </div>
  )
}
