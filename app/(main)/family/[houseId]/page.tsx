'use client'

/**
 * A family's own page — the single-family view of the merged home stream
 * (the "group page" to Home's "news feed"), in Home's own two-column shape.
 *
 * The main column is the family presented: its header (name, faces, the
 * doorways into its tree), then what asks something of you (your unclaimed
 * place, a keeper's queue), then the composer and this family's memories.
 * The rail is who is here and what approaches: the member roster, the
 * keeper's folded tools, this family's giỗ.
 *
 * Visiting is cheap: feed, roster and remembrance are all fetched with THIS
 * house's own token, so peeking at Nhà Ngoại never disturbs the active
 * context. The header's doorway chips are the honest switch — they make
 * this family the active one AND go.
 */

import '@/app/vietfam.css'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useHouseFeed, useHouseTaggablePeople } from '@/hooks/use-merged-feed'
import { useHouses, useCrossHouseNav } from '@/hooks/use-houses'
import { useHouseMembers } from '@/hooks/use-house-members'
import { useMyName } from '@/hooks/use-user'
import { usePermission } from '@/contexts/auth-context'
import { givenName } from '@/lib/home/greeting'
import { newestPostAt } from '@/lib/home/family-activity'
import { setActiveHouse } from '@/lib/auth/sessions'
import { ComposeBar, MemoryCard } from '@/components/home/feed-cards'
import { ChiCard } from '@/components/family/chi-card'
import { FamilyGio } from '@/components/family/family-gio'
import { FamilyHeader } from '@/components/family/family-header'
import { IdentityHub } from '@/components/family/identity-hub'
import { KeeperTools } from '@/components/family/keeper-tools'
import { MembersCard } from '@/components/family/members-card'
import { InviteDialog } from '@/components/layout/invite-dialog'
import { t } from '@/lib/i18n'

const QUIET_LINE = {
  fontFamily: 'var(--vf-font-display)',
  fontStyle: 'italic',
  fontSize: 14,
  color: 'var(--vf-fg-3)',
} as const

export default function FamilyPage() {
  const params = useParams<{ houseId: string }>()
  const houseId = params?.houseId ?? ''
  const { activeId } = useHouses()
  const goToHouse = useCrossHouseNav()
  const { house, posts, isLoading, isError } = useHouseFeed(houseId)
  const members = useHouseMembers(houseId)
  const { people, isLoading: peopleLoading } = useHouseTaggablePeople(houseId)
  const canManage = usePermission('canManageUsers')
  const myName = useMyName()
  const [inviteOpen, setInviteOpen] = useState(false)

  if (!house) {
    return (
      <div className="vietfam" style={{ borderRadius: 16, padding: '40px 24px 56px' }}>
        <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center' }}>
          <h1 className="vf-display" style={{ fontSize: 32, margin: '0 0 12px' }}>
            {t('Not one of your families')}
          </h1>
          <p
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 15,
              color: 'var(--vf-fg-3)',
            }}
          >
            {t("This family space isn't signed in on this device. Join it with an invite link, or add it from the family menu.")}
          </p>
          <Link
            href="/home"
            className="vf-btn vf-btn-secondary"
            style={{ fontSize: 13, textDecoration: 'none' }}
          >
            {t('← Back home')}
          </Link>
        </div>
      </div>
    )
  }

  const isActive = house.id === activeId
  const feedReady = !isLoading && !isError

  const openInvite = () => {
    // Invites mint with the active house's token — step in silently first.
    if (!isActive) setActiveHouse(house.id)
    setInviteOpen(true)
  }

  return (
    <div className="vietfam" style={{ borderRadius: 16 }}>
      <div className="vf-home">
        <main style={{ display: 'flex', flexDirection: 'column', gap: 26, minWidth: 0 }}>
          <FamilyHeader
            house={house}
            isActive={isActive}
            members={members.data}
            peopleCount={peopleLoading ? null : people.length}
            lastPostAt={newestPostAt(posts)}
            feedReady={feedReady}
            onInvite={openInvite}
          />

          <div>
            {/* Step 2 of the journey — rendered only while it asks something. */}
            <IdentityHub isActiveHouse={isActive} houseId={house.id} />

            <ComposeBar
              givenName={myName ? givenName(myName) : undefined}
              targetHouseId={house.id}
              prompt={t('Share a memory with {family}…', { family: house.label })}
            />

            {isLoading ? (
              <div style={QUIET_LINE}>{t("Gathering this family's memories…")}</div>
            ) : isError ? (
              <div style={QUIET_LINE}>
                {t('{family} could not be reached. Its memories will return when it can.', {
                  family: house.label,
                })}
              </div>
            ) : posts.length === 0 ? (
              // The landing spot right after founding or joining — an
              // invitation to begin, not a shrug.
              <div
                style={{
                  background: '#fff',
                  border: '1px solid var(--vf-border)',
                  borderRadius: 12,
                  boxShadow: 'var(--vf-shadow-xs)',
                  padding: '22px 20px',
                }}
              >
                <p className="vf-lede" style={{ fontSize: 17, margin: 0 }}>
                  {t("Nothing here yet — this is where {family}'s memories will gather.", {
                    family: house.label,
                  })}
                </p>
                <p style={{ fontSize: 13, color: 'var(--vf-fg-3)', margin: '8px 0 16px' }}>
                  {t('A memory can be small: a photo, a dish, the way someone said your name.')}
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="vf-btn vf-btn-primary"
                    style={{ fontSize: 13 }}
                    onClick={openInvite}
                  >
                    {t('Invite someone')}
                  </button>
                  <button
                    type="button"
                    className="vf-btn vf-btn-secondary"
                    style={{ fontSize: 13 }}
                    onClick={() => goToHouse(house.id, '/people/new')}
                  >
                    {t('Add people to the tree')}
                  </button>
                </div>
              </div>
            ) : (
              posts.map((post) => (
                <MemoryCard key={post.id} post={post} showHouseTag={false} />
              ))
            )}
          </div>
        </main>

        <aside className="vf-home-rail">
          <ChiCard house={house} isActiveHouse={isActive} />
          <MembersCard isActiveHouse={isActive} houseId={house.id} />
          {isActive && canManage ? <KeeperTools /> : null}
          <div className="vf-rail-zone-label">{t('· Remembrance')}</div>
          <FamilyGio houseId={house.id} />
        </aside>
      </div>

      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} />
    </div>
  )
}
