'use client'

/**
 * The feed's building blocks: a compose bar and one adaptive MemoryCard.
 *
 * There is no longer a photo/story/recipe split — a Memory renders from
 * whatever it contains (title, words, a photo, a quoted recipe), and shows
 * its anchor: "· about <person>", linking to that person's wall.
 *
 * A post may come from ANY of your families (the merged home stream). When
 * it does, it carries its house: the card shows a house tag (a doorway to
 * that family's page), and hearts/replies/person-links go back to that
 * house — with its token, switching context only when navigation demands it.
 */

import { useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import type { Post, ReactionKind } from '@/types/social'
import { useAddReply, useMySocialProfile, useToggleReaction } from '@/hooks/use-social'
import { useHouseNames, useHouseReaction, useHouseReply } from '@/hooks/use-merged-feed'
import { useCrossHouseNav, useHouses } from '@/hooks/use-houses'
import type { TaggablePerson } from '@/hooks/use-home-data'
import { GradientAvatar, PhotoBlock } from './primitives'
import { MemberFace } from './member-face'
import { FeedReply } from './feed-bits'
import { PersonNameLink } from './person-name-link'
import { ReactionRow } from './reaction-row'
import { ComposeDialog } from './compose-dialog'
import { kinLabel, whenLabel } from '@/lib/home/social-labels'
import { t } from '@/lib/i18n'

/** A Post, possibly tagged with the house it came from (merged stream). */
export type FeedPost = Post & { houseId?: string; houseLabel?: string }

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
  targetHouseId,
  targetBranchId,
}: {
  /** Omitted when we have no human name for the person yet. */
  givenName?: string
  about?: TaggablePerson
  prompt?: string
  /** Lock composing to one family (the family page). Default: pick, or active. */
  targetHouseId?: string
  /** Lock composing to one chi (its page). */
  targetBranchId?: string
}) {
  const [open, setOpen] = useState(false)
  // Your own face on the composer — same ['social','me'] query the app bar
  // already holds, so this costs no extra request.
  const { data: myProfile } = useMySocialProfile()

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
        {myProfile ? (
          <MemberFace profile={myProfile} houseId={targetHouseId} size={30} />
        ) : (
          <GradientAvatar size={30} mine />
        )}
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
          {prompt ??
            (givenName
              ? t('What do you remember, {name}?', { name: givenName })
              : t('What do you remember?'))}
        </span>
        <span
          className="vf-btn vf-btn-secondary"
          style={{ fontSize: 12, padding: '7px 12px', pointerEvents: 'none' }}
        >
          {t('Share a memory')}
        </span>
      </div>
      <ComposeDialog open={open} onOpenChange={setOpen} about={about} targetHouseId={targetHouseId}
        targetBranchId={targetBranchId} />
    </>
  )
}

function ReplyPill({ post }: { post: FeedPost }) {
  const [text, setText] = useState('')
  const addReply = useAddReply()
  const addHouseReply = useHouseReply()
  const pending = addReply.isPending || addHouseReply.isPending

  const submit = () => {
    const body = text.trim()
    if (!body || pending) return
    if (post.houseId) {
      addHouseReply.mutate(
        { houseId: post.houseId, postId: post.id, body },
        { onSuccess: () => setText('') }
      )
    } else {
      addReply.mutate({ postId: post.id, body }, { onSuccess: () => setText('') })
    }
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
          placeholder={t('Reply to {name}…', { name: post.author.displayName })}
          disabled={pending}
          aria-label={t('Reply to {name}', { name: post.author.displayName })}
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

/**
 * "· about Cụ cố Tâm, Bảo" — the anchor, linking to each person's wall.
 * Handles belong to the post's OWN house; names resolve there, and following
 * one from another family's post switches into that family first.
 */
function AnchorLine({
  handles,
  topic,
  houseId,
}: {
  handles: string[]
  topic?: string
  houseId?: string
}) {
  const nameOf = useHouseNames(houseId)
  const { activeId } = useHouses()
  const crossNav = useCrossHouseNav()
  const foreign = Boolean(houseId) && houseId !== activeId

  if (handles.length === 0) {
    // Legacy/mock posts carried a freetext topic instead of real handles.
    return topic ? <div style={ANCHOR_STYLE}>· {topic}</div> : null
  }
  return (
    <div style={ANCHOR_STYLE}>
      {t('· about')}{' '}
      {handles.map((handle, i) => (
        <span key={handle}>
          {i > 0 ? ', ' : ''}
          {foreign ? (
            <button
              type="button"
              onClick={() => crossNav(houseId!, `/people/${handle}`)}
              style={{
                ...ANCHOR_STYLE,
                marginTop: 0,
                display: 'inline',
                padding: 0,
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                color: 'var(--bronze-700)',
              }}
            >
              {nameOf(handle)}
            </button>
          ) : (
            <Link
              href={`/people/${handle}`}
              style={{ color: 'var(--bronze-700)', textDecoration: 'none' }}
            >
              {nameOf(handle)}
            </Link>
          )}
        </span>
      ))}
    </div>
  )
}

/**
 * Who wrote this — and, when they have claimed their place in the gia phả,
 * a doorway to it.
 *
 * An unlinked name is the difference between a post somebody wrote and a
 * post that merely has a name printed on it: claimed authors are people you
 * can go and read about. Following one out of another family's post switches
 * into that family first, exactly as a person anchor does.
 */
function AuthorName({ post }: { post: FeedPost }) {
  const label = (
    <>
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
          {t('YOU')}
        </span>
      ) : null}
    </>
  )

  const style = { fontSize: 13.5, color: 'var(--vf-fg-1)', fontWeight: 500 } as const
  return (
    <div style={style}>
      <PersonNameLink handle={post.author.personHandle} houseId={post.houseId}>
        {label}
      </PersonNameLink>
    </div>
  )
}

/**
 * One Memory, rendered from whatever it holds.
 */
export function MemoryCard({
  post,
  showHouseTag = true,
  showBranchTag = true,
}: {
  post: FeedPost
  /** The family page hides the tag — every post there is from that family. */
  showHouseTag?: boolean
  /** A chi's own page hides its name the same way. */
  showBranchTag?: boolean
}) {
  const toggleReaction = useToggleReaction()
  const toggleHouseReaction = useHouseReaction()
  const anchors = post.personHandles ?? []
  // "· Nhà Nội › Chi ông Ba" — where this memory lives, as a doorway there.
  // A memory for a chi opens the chi's room; one for the whole house, the
  // family page.
  const houseTag = showHouseTag && post.houseId && post.houseLabel ? post.houseLabel : null
  const chiTag = showBranchTag && post.branch ? post.branch.name : null
  const tagHref = !post.houseId
    ? null
    : chiTag && post.branch
      ? `/family/${post.houseId}/chi/${post.branch.id}`
      : `/family/${post.houseId}`
  const photoForward = Boolean(post.photo) && (post.body?.length ?? 0) < 120

  // One fork for the whole card: post reactions and reply reactions both go
  // back to the post's own house, with its token.
  const onToggleReaction = (kind: ReactionKind, on: boolean, replyId?: string) => {
    const vars = {
      subject: replyId ? ('reply' as const) : ('post' as const),
      postId: post.id,
      replyId,
      kind,
      on,
    }
    if (post.houseId) {
      toggleHouseReaction.mutate({ houseId: post.houseId, ...vars })
    } else {
      toggleReaction.mutate(vars)
    }
  }

  return (
    <article style={{ ...CARD_STYLE, padding: 22, marginBottom: 16 }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <MemberFace profile={post.author} houseId={post.houseId} size={32} />
          <div style={{ minWidth: 0 }}>
            <AuthorName post={post} />
            <div
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 11.5,
                color: 'var(--vf-fg-3)',
              }}
            >
              {kinLabel(post.author.kinLabel)}
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right', flex: '0 0 auto' }}>
          {tagHref && (houseTag || chiTag) ? (
            <Link
              href={tagHref}
              style={{
                display: 'block',
                fontFamily: 'var(--vf-font-mono)',
                fontSize: 9,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'var(--jade-700)',
                textDecoration: 'none',
              }}
            >
              · {[houseTag, chiTag].filter(Boolean).join(' › ')}
            </Link>
          ) : null}
          <AnchorLine handles={anchors} topic={post.topic} houseId={post.houseId} />
          {/* The server's own "2w ago" is English-only; ours reads the same
              timestamp in whatever language the page is in. */}
          <div style={{ fontSize: 11, color: 'var(--vf-fg-4)', marginTop: 2 }}>
            {whenLabel(post.createdAt) || post.whenLabel}
          </div>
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

      {/* footer: reactions + replies */}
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
          <ReactionRow
            reactions={post.reactions}
            onToggle={(kind, on) => onToggleReaction(kind, on)}
          />
          <span>
            ·{' '}
            {post.replies.length === 1
              ? t('1 reply')
              : t('{n} replies', { n: post.replies.length })}
          </span>
        </div>
        {post.replies.map((reply, index) => (
          <FeedReply
            key={reply.id}
            reply={reply}
            seed={index}
            houseId={post.houseId}
            onToggleReaction={(kind, on) => onToggleReaction(kind, on, reply.id)}
          />
        ))}
        <ReplyPill post={post} />
      </div>
    </article>
  )
}
