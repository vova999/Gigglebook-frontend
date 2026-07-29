'use client'

/**
 * "The week so far" — the family feed. One stream of Memories (no format
 * filters; you find old memories through people and time, not categories).
 */

import Link from 'next/link'
import { useFeed } from '@/hooks/use-social'
import { SectionMark } from './primitives'
import { ComposeBar, MemoryCard } from './feed-cards'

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

export function FeedSection({ givenName }: { givenName: string }) {
  const feed = useFeed('all')
  const posts = feed.data ?? []

  return (
    <section id="feed" style={{ scrollMarginTop: '5.5rem' }}>
      <div style={{ marginBottom: 16 }}>
        <SectionMark>The week so far</SectionMark>
      </div>

      <ComposeBar givenName={givenName} />

      {feed.isLoading ? (
        <FeedSkeleton />
      ) : feed.isError ? (
        <div
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 14,
            color: 'var(--vf-fg-3)',
            padding: '18px 0',
          }}
        >
          The feed is resting — it could not be reached. Try again in a moment.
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
          Nothing here yet. Be the first to write something down.
        </div>
      ) : (
        posts.map((post) => <MemoryCard key={post.id} post={post} />)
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
          Read the rest of the week →
        </Link>
      </div>
    </section>
  )
}
