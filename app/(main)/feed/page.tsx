'use client'

/**
 * The full feed — one editorial column of Memories from ALL your families,
 * newest first (the merged home stream, uncut). Each post's house tag opens
 * that family's own page for the single-family view.
 */

import '@/app/vietfam.css'
import { useMergedFeed } from '@/hooks/use-merged-feed'
import { useMyName } from '@/hooks/use-user'
import { givenName } from '@/lib/home/greeting'
import { SectionMark } from '@/components/home/primitives'
import { ComposeBar, MemoryCard } from '@/components/home/feed-cards'
import { t } from '@/lib/i18n'

export default function FeedPage() {
  const feed = useMergedFeed('all')
  const myName = useMyName()
  const posts = feed.posts

  return (
    <div className="vietfam" style={{ borderRadius: 16, padding: '40px 24px 56px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <div style={{ marginBottom: 8 }}>
          <SectionMark>{feed.multiHouse ? t('The feed · all your families') : t('The feed')}</SectionMark>
        </div>

        <h1 className="vf-display" style={{ fontSize: 40, margin: '0 0 20px' }}>
          {t('The week, and the weeks before.')}
        </h1>

        <ComposeBar givenName={myName ? givenName(myName) : undefined} />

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
              {t('Gathering the week…')}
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
              {t('Nothing here yet. Be the first to write something down.')}
            </div>
          ) : (
            posts.map((post) => <MemoryCard key={`${post.houseId}:${post.id}`} post={post} />)
          )}
        </div>
      </div>
    </div>
  )
}
