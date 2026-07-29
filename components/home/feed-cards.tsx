'use client'

/**
 * The feed's building blocks: a compose bar and one adaptive MemoryCard.
 *
 * There is no longer a photo/story/recipe split — a Memory renders from
 * whatever it contains (title, words, a photo, a quoted recipe), and shows
 * its anchor: "· about <person>", linking to that person's wall.
 */

import { useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import type { Post } from '@/types/social'
import { useAddReply, useToggleHeart } from '@/hooks/use-social'
import { useHandleNames } from '@/hooks/use-home-data'
import type { TaggablePerson } from '@/hooks/use-home-data'
import { GradientAvatar, PhotoBlock } from './primitives'
import { FeedReply } from './feed-bits'
import { ComposeDialog } from './compose-dialog'

const CARD_STYLE = {
  background: '#fff',
  border: '1px solid var(--vf-border)',
  borderRadius: 12,
  boxShadow: 'var(--vf-shadow-sm)',
} as const

export function ComposeBar({
  givenName,
  about,
  prompt,
}: {
  givenName: string
  about?: TaggablePerson
  prompt?: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <div
        style={{
          background: '#fff',
          border: '1px solid var(--vf-border)',
          borderRadius: 10,
          padding: '14px 16px',
          marginBottom: 18,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          boxShadow: 'var(--vf-shadow-xs)',
          cursor: 'text',
        }}
        onClick={() => setOpen(true)}
      >
        <GradientAvatar size={30} mine />
        <span
          style={{
            flex: 1,
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 15,
            color: 'var(--vf-fg-3)',
            minWidth: 0,
          }}
        >
          {prompt ?? `What do you remember, ${givenName}?`}
        </span>
        <span
          className="vf-btn vf-btn-secondary"
          style={{ fontSize: 12, padding: '7px 12px', pointerEvents: 'none' }}
        >
          Share a memory
        </span>
      </div>
      <ComposeDialog open={open} onOpenChange={setOpen} about={about} />
    </>
  )
}

function ReplyPill({ post }: { post: Post }) {
  const [text, setText] = useState('')
  const addReply = useAddReply()

  const submit = () => {
    const body = text.trim()
    if (!body || addReply.isPending) return
    addReply.mutate({ postId: post.id, body }, { onSuccess: () => setText('') })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      submit()
    }
  }

  return (
    <div style={{ marginTop: 12 }}>
      <div className="vf-reply-pill">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={`Reply to ${post.author.displayName}…`}
          disabled={addReply.isPending}
          aria-label={`Reply to ${post.author.displayName}`}
        />
      </div>
    </div>
  )
}

const ANCHOR_STYLE = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 9,
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'var(--bronze-500)',
  marginTop: 2,
} as const

/** "· about Cụ cố Tâm, Bảo" — the anchor, linking to each person's wall. */
function AnchorLine({ handles, topic }: { handles: string[]; topic?: string }) {
  const nameOf = useHandleNames()
  if (handles.length === 0) {
    // Legacy/mock posts carried a freetext topic instead of real handles.
    return topic ? <div style={ANCHOR_STYLE}>· {topic}</div> : null
  }
  return (
    <div style={ANCHOR_STYLE}>
      · about{' '}
      {handles.map((handle, i) => (
        <span key={handle}>
          {i > 0 ? ', ' : ''}
          <Link
            href={`/people/${handle}`}
            style={{ color: 'var(--bronze-700)', textDecoration: 'none' }}
          >
            {nameOf(handle)}
          </Link>
        </span>
      ))}
    </div>
  )
}

/**
 * One Memory, rendered from whatever it holds.
 */
export function MemoryCard({ post }: { post: Post }) {
  const toggleHeart = useToggleHeart()
  const anchors = post.personHandles ?? []
  const photoForward = Boolean(post.photo) && (post.body?.length ?? 0) < 120

  return (
    <article style={{ ...CARD_STYLE, padding: 22, marginBottom: 16 }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <GradientAvatar size={32} mine={post.author.isMe} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, color: 'var(--vf-fg-1)', fontWeight: 500 }}>
              {post.author.displayName}
              {post.author.isMe ? (
                <span
                  style={{
                    marginLeft: 6,
                    fontFamily: 'var(--vf-font-mono)',
                    fontSize: 9,
                    letterSpacing: '0.14em',
                    color: 'var(--jade-700)',
                  }}
                >
                  YOU
                </span>
              ) : null}
            </div>
            <div
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 11.5,
                color: 'var(--vf-fg-3)',
              }}
            >
              {post.author.kinLabel}
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right', flex: '0 0 auto' }}>
          <AnchorLine handles={anchors} topic={post.topic} />
          <div style={{ fontSize: 11, color: 'var(--vf-fg-4)', marginTop: 2 }}>{post.whenLabel}</div>
        </div>
      </div>

      {/* title */}
      {post.title ? (
        <h3
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontWeight: 500,
            fontSize: 24,
            lineHeight: 1.18,
            color: 'var(--vf-fg-1)',
            letterSpacing: '-0.01em',
            margin: '12px 0 8px',
          }}
        >
          {post.title}
        </h3>
      ) : null}

      {/* body (above the photo unless photo-forward) */}
      {post.body && !photoForward ? (
        <p style={{ margin: '8px 0 14px', fontSize: 14, lineHeight: 1.7, color: 'var(--vf-fg-2)' }}>
          {post.body}
        </p>
      ) : null}

      {/* photo */}
      {post.photo ? (
        <div style={{ marginTop: post.title || (post.body && !photoForward) ? 0 : 12 }}>
          <PhotoBlock tone={post.photo.tone} src={post.photo.src} height={photoForward ? 260 : 220} />
        </div>
      ) : null}

      {/* photo-forward caption / short body sits under the image */}
      {post.body && photoForward ? (
        <p
          style={{
            margin: '12px 0 0',
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 15,
            lineHeight: 1.45,
            color: 'var(--vf-fg-2)',
          }}
        >
          {post.body}
        </p>
      ) : null}
      {post.photo?.caption ? (
        <p
          style={{
            margin: '12px 0 0',
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 15,
            lineHeight: 1.45,
            color: 'var(--vf-fg-2)',
          }}
        >
          {post.photo.caption}
        </p>
      ) : null}

      {/* legacy recipe quote */}
      {post.quote ? (
        <div
          style={{
            marginTop: 12,
            padding: '12px 14px',
            background: 'var(--paper-50)',
            borderLeft: '2px solid var(--bronze-300)',
            borderRadius: '0 4px 4px 0',
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 14,
            lineHeight: 1.55,
            color: 'var(--vf-fg-2)',
          }}
        >
          {post.quote}
        </div>
      ) : null}

      {/* footer: hearts + replies */}
      <div
        style={{
          marginTop: 16,
          paddingTop: 14,
          borderTop: '1px solid var(--vf-border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 14,
            alignItems: 'center',
            fontSize: 11.5,
            color: 'var(--vf-fg-3)',
            marginBottom: post.replies.length ? 12 : 0,
          }}
        >
          <button
            type="button"
            onClick={() => toggleHeart.mutate({ postId: post.id, on: !post.myHeart })}
            aria-pressed={post.myHeart}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              fontSize: 11.5,
              color: post.myHeart ? 'var(--lacquer-600)' : 'var(--vf-fg-3)',
              fontWeight: post.myHeart ? 500 : 400,
            }}
          >
            · {post.hearts} {post.hearts === 1 ? 'heart' : 'hearts'}
          </button>
          <span>
            · {post.replies.length} {post.replies.length === 1 ? 'reply' : 'replies'}
          </span>
        </div>
        {post.replies.map((reply, index) => (
          <FeedReply key={reply.id} reply={reply} seed={index} />
        ))}
        <ReplyPill post={post} />
      </div>
    </article>
  )
}
