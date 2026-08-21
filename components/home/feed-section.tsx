'use client'

/**
 * "The week so far" — ALL your families' feeds in one stream, newest first
 * (the Facebook-home model — no switching to keep up). Each post carries a
 * house tag that opens that family's own page. Families that can't be
 * reached are named loudly; a shorter feed must never look complete.
 */

import Link from 'next/link'
import { useMergedFeed } from '@/hooks/use-merged-feed'
import type { TaggablePerson } from '@/hooks/use-home-data'
import { SectionMark } from './primitives'
import { ComposeBar, MemoryCard } from './feed-cards'
import { t } from '@/lib/i18n'

/** A giỗ inside the week: the composer becomes the invitation to remember. */
export interface GioPrompt {
  about: TaggablePerson
  targetHouseId?: string
  prompt: string
}

function FeedSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {[200, 120].map((height, index) => (
        <div
          key={index}
          style={{
            height,
            borderRadius: 12,
            border: '1px solid var(--vf-border)',
            background:
              'linear-gradient(100deg, var(--paper-50) 40%, rgba(255,255,255,0.7) 50%, var(--paper-50) 60%)',
          }}
        />
      ))}
    </div>
  )
}

export function FeedSection({
  givenName,
  gioPrompt,
}: {
  givenName?: string
  gioPrompt?: GioPrompt
}) {
  const feed = useMergedFeed('all')
  const posts = feed.posts

  return (
    <section id="feed" style={{ scrollMarginTop: '5.5rem' }}>
      <div style={{ marginBottom: 16 }}>
        <SectionMark>
          {feed.multiHouse ? t('The week so far · all your families') : t('The week so far')}
        </SectionMark>
      </div>

      {gioPrompt ? (
        <div
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 9,
            letterSpacing: '0.18em',
            color: 'var(--bronze-500)',
            textTransform: 'uppercase',
            margin: '0 0 6px',
          }}
        >
          {t('· Giỗ approaching')}
        </div>
      ) : null}
      <ComposeBar
        givenName={givenName}
        about={gioPrompt?.about}
        prompt={gioPrompt?.prompt}
        targetHouseId={gioPrompt?.targetHouseId}
      />

      {feed.unreachable.map((house) => (
        <div
          key={house.houseId}
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 10,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--lacquer-600)',
            padding: '6px 0 10px',
          }}
        >
          ·{' '}
          {t('{family} could not be reached — its memories are missing here', {
            family: house.label,
          })}
        </div>
      ))}

      {feed.isLoading ? (
        <FeedSkeleton />
      ) : posts.length === 0 && feed.unreachable.length > 0 ? (
        <div
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 14,
            color: 'var(--vf-fg-3)',
            padding: '18px 0',
          }}
        >
          {t('The feed is resting — it could not be reached. Try again in a moment.')}
        </div>
      ) : posts.length === 0 ? (
        <div
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 14,
            color: 'var(--vf-fg-3)',
            padding: '18px 0',
          }}
        >
          {t('Nothing here yet. Be the first to write something down.')}
        </div>
      ) : (
        posts.map((post) => <MemoryCard key={`${post.houseId}:${post.id}`} post={post} />)
      )}

      <div style={{ marginTop: 18, textAlign: 'center' }}>
        <Link
          href="/feed"
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 14,
            color: 'var(--vf-fg-3)',
            textDecoration: 'none',
          }}
        >
          {t('Read the rest of the week →')}
        </Link>
      </div>
    </section>
  )
}
