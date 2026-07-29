'use client'

/**
 * The full family feed — one editorial column of Memories.
 */

import '@/app/vietfam.css'
import { useFeed } from '@/hooks/use-social'
import { useMyName } from '@/hooks/use-user'
import { givenName } from '@/lib/home/greeting'
import { SectionMark } from '@/components/home/primitives'
import { ComposeBar, MemoryCard } from '@/components/home/feed-cards'

export default function FeedPage() {
  const feed = useFeed('all')
  const myName = useMyName()
  const posts = feed.data ?? []

  return (
    <div className="vietfam" style={{ borderRadius: 16, padding: '40px 24px 56px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <div style={{ marginBottom: 8 }}>
          <SectionMark>The feed</SectionMark>
        </div>

        <h1 className="vf-display" style={{ fontSize: 40, margin: '0 0 20px' }}>
          The week, and the weeks before.
        </h1>

        <ComposeBar givenName={givenName(myName)} />

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {feed.isLoading ? (
            <div
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 14,
                color: 'var(--vf-fg-3)',
              }}
            >
              Gathering the week…
            </div>
          ) : posts.length === 0 ? (
            <div
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 14,
                color: 'var(--vf-fg-3)',
              }}
            >
              Nothing here yet. Be the first to write something down.
            </div>
          ) : (
            posts.map((post) => <MemoryCard key={post.id} post={post} />)
          )}
        </div>
      </div>
    </div>
  )
}
