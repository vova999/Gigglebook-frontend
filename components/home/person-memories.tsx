'use client'

/**
 * A person's Memory Wall — the output of the whole product. Everything the
 * family has remembered about this person, and a place to add more (the
 * composer here is pre-tagged to them).
 */

import '@/app/vietfam.css'
import { usePersonMemories } from '@/hooks/use-social'
import { useMyName } from '@/hooks/use-user'
import { givenName } from '@/lib/home/greeting'
import { ComposeBar, MemoryCard } from './feed-cards'
import { SectionMark } from './primitives'
import { t } from '@/lib/i18n'

export function PersonMemories({ handle, name }: { handle: string; name: string }) {
  const memories = usePersonMemories(handle)
  const myName = useMyName()
  const posts = memories.data ?? []

  return (
    <div
      className="vietfam"
      style={{ background: 'transparent', borderRadius: 12, padding: '4px 0' }}
    >
      <div style={{ maxWidth: 680 }}>
        <div style={{ marginBottom: 12 }}>
          <SectionMark>{t('Memories')}</SectionMark>
        </div>
        <p
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 16,
            color: 'var(--vf-fg-3)',
            margin: '0 0 18px',
          }}
        >
          {t('What the family remembers of {name}.', { name })}
        </p>

        <ComposeBar
          givenName={myName ? givenName(myName) : undefined}
          about={{ handle, name }}
          prompt={t('Share a memory of {name}…', { name })}
        />

        {memories.isLoading ? (
          <div
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 14,
              color: 'var(--vf-fg-3)',
            }}
          >
            {t('Gathering memories…')}
          </div>
        ) : posts.length === 0 ? (
          <div
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 14,
              color: 'var(--vf-fg-3)',
              padding: '8px 0',
            }}
          >
            {t('Nothing here yet. Be the first to remember {name} — a photo, a story, a small thing.', {
              name,
            })}
          </div>
        ) : (
          posts.map((post) => <MemoryCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  )
}
