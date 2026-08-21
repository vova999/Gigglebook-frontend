'use client'

/**
 * A family's own page — the single-family view of the merged home stream
 * (the "group page" to Home's "news feed"). Only this family's memories,
 * a composer locked to this family, and a doorway to make it the active
 * context for the rest of the app (tree, people, search).
 *
 * Visiting is cheap: the feed is fetched with THIS house's own token, so
 * peeking at Nhà Ngoại never disturbs the active context.
 */

import '@/app/vietfam.css'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { Pencil } from 'lucide-react'
import { useHouseFeed } from '@/hooks/use-merged-feed'
import { useHouses } from '@/hooks/use-houses'
import { useMyName } from '@/hooks/use-user'
import { givenName } from '@/lib/home/greeting'
import { renameHouse, setActiveHouse } from '@/lib/auth/sessions'
import { SectionMark } from '@/components/home/primitives'
import { ComposeBar, MemoryCard } from '@/components/home/feed-cards'
import { IdentityHub } from '@/components/family/identity-hub'
import { MembersCard } from '@/components/family/members-card'
import { InviteDialog } from '@/components/layout/invite-dialog'
import { Input } from '@/components/ui/input'
import { t } from '@/lib/i18n'

export default function FamilyPage() {
  const params = useParams<{ houseId: string }>()
  const houseId = params?.houseId ?? ''
  const { activeId } = useHouses()
  const { house, posts, isLoading, isError } = useHouseFeed(houseId)
  const myName = useMyName()
  const [editingName, setEditingName] = useState<string | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)

  const saveName = () => {
    const name = editingName?.trim()
    if (house && name && name !== house.label) {
      renameHouse(house.id, name)
      toast.success(t('Family renamed'))
    }
    setEditingName(null)
  }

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

  return (
    <div className="vietfam" style={{ borderRadius: 16, padding: '40px 24px 56px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <div style={{ marginBottom: 8 }}>
          <SectionMark>{t('Family space')}</SectionMark>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
            marginBottom: 6,
          }}
        >
          {editingName !== null ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 220 }}>
              <Input
                autoFocus
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveName()
                  if (e.key === 'Escape') setEditingName(null)
                }}
                style={{ fontSize: 18 }}
              />
              <button
                type="button"
                className="vf-btn vf-btn-primary"
                style={{ fontSize: 12 }}
                onClick={saveName}
              >
                {t('Save')}
              </button>
            </div>
          ) : (
            <h1
              className="vf-display"
              style={{ fontSize: 40, margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}
            >
              {house.label}
              <button
                type="button"
                aria-label={t('Rename this family')}
                title={t('Rename — how it appears on this device')}
                onClick={() => setEditingName(house.label)}
                style={{
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  color: 'var(--vf-fg-4)',
                  padding: 2,
                }}
              >
                <Pencil className="h-4 w-4" />
              </button>
            </h1>
          )}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingBottom: 6 }}>
            {/* Inviting is a per-family act — it lives here, where the
                family is named on the page, not in the global bar. */}
            <button
              type="button"
              className="vf-btn vf-btn-secondary"
              style={{ fontSize: 12 }}
              onClick={() => {
                if (!isActive) setActiveHouse(house.id)
                setInviteOpen(true)
              }}
            >
              {t('Invite to {family}', { family: house.label })}
            </button>
            {isActive ? (
              <span
                style={{
                  fontFamily: 'var(--vf-font-mono)',
                  fontSize: 10,
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: 'var(--jade-700)',
                }}
              >
                {t("· you're browsing this one")}
              </span>
            ) : (
              <button
                type="button"
                className="vf-btn vf-btn-ghost"
                style={{ fontSize: 12 }}
                onClick={() => {
                  setActiveHouse(house.id)
                  toast.success(t('Now browsing {family}', { family: house.label }))
                }}
              >
                {t("Browse this family's tree")}
              </button>
            )}
          </div>
        </div>

        <div style={{ marginBottom: 20 }} />

        <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} />

        {/* Step 2 of the journey: who are you here? */}
        <IdentityHub isActiveHouse={isActive} />

        {/* Who else is here — and the keeper's correction levers. */}
        <MembersCard isActiveHouse={isActive} houseId={house.id} />

        <ComposeBar
          givenName={myName ? givenName(myName) : undefined}
          targetHouseId={house.id}
          prompt={t('Share a memory with {family}…', { family: house.label })}
        />

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {isLoading ? (
            <div
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 14,
                color: 'var(--vf-fg-3)',
              }}
            >
              {t("Gathering this family's memories…")}
            </div>
          ) : isError ? (
            <div
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 14,
                color: 'var(--vf-fg-3)',
              }}
            >
              {t('{family} could not be reached. Its memories will return when it can.', {
                family: house.label,
              })}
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
            posts.map((post) => (
              <MemoryCard key={post.id} post={post} showHouseTag={false} />
            ))
          )}
        </div>
      </div>
    </div>
  )
}
