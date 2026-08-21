'use client'

/**
 * The curated reaction strip: one chip per emoji the family has left, plus
 * a quiet opener that reveals the six-emoji palette inline (no portal —
 * nothing in the feed floats). `compact` is the reply-sized variant.
 */

import { useState } from 'react'
import {
  REACTION_EMOJI,
  REACTION_KINDS,
  type ReactionKind,
  type ReactionSummary,
} from '@/types/social'
import { t } from '@/lib/i18n'

export function ReactionRow({
  reactions: reactionsProp,
  onToggle,
  compact = false,
}: {
  reactions: ReactionSummary[]
  onToggle: (kind: ReactionKind, on: boolean) => void
  compact?: boolean
}) {
  // A response minted by a pre-reactions backend has no `reactions` yet;
  // an empty row beats a crashed feed during that overlap.
  const reactions = reactionsProp ?? []
  const [open, setOpen] = useState(false)
  const pick = (kind: ReactionKind, on: boolean) => {
    onToggle(kind, on)
    setOpen(false)
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      {reactions.map((r) => (
        <button
          key={r.kind}
          type="button"
          onClick={() => pick(r.kind, !r.mine)}
          aria-pressed={r.mine}
          title={r.kind}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: compact ? '0px 7px' : '1px 9px',
            borderRadius: 999,
            border: `1px solid ${r.mine ? 'var(--lacquer-300)' : 'var(--vf-border)'}`,
            background: r.mine ? 'var(--lacquer-50)' : 'transparent',
            color: r.mine ? 'var(--lacquer-700)' : 'var(--vf-fg-3)',
            cursor: 'pointer',
            fontSize: compact ? 11.5 : 12.5,
            lineHeight: 1.8,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span aria-hidden style={{ fontSize: compact ? 11 : 12.5 }}>
            {REACTION_EMOJI[r.kind]}
          </span>
          {r.count}
        </button>
      ))}
      {open ? (
        <span
          style={{
            display: 'inline-flex',
            gap: 2,
            border: '1px solid var(--vf-border)',
            borderRadius: 999,
            padding: '1px 4px',
            background: '#fff',
          }}
        >
          {REACTION_KINDS.map((kind) => {
            const mine = reactions.some((r) => r.kind === kind && r.mine)
            return (
              <button
                key={kind}
                type="button"
                onClick={() => pick(kind, !mine)}
                aria-pressed={mine}
                title={kind}
                style={{
                  padding: compact ? '1px 3px' : '2px 4px',
                  border: 'none',
                  borderRadius: 999,
                  background: mine ? 'var(--lacquer-50)' : 'none',
                  cursor: 'pointer',
                  fontSize: compact ? 13 : 15,
                  lineHeight: 1.3,
                }}
              >
                {REACTION_EMOJI[kind]}
              </button>
            )
          })}
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('React')}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            fontSize: compact ? 11 : 11.5,
            color: 'var(--vf-fg-3)',
          }}
        >
          {reactions.length ? '+' : t('· react')}
        </button>
      )}
    </div>
  )
}
