'use client'

/**
 * A chi's own room — one branch of a family, in the family page's shape.
 *
 * The main column is the chi presented: its header, then — for those in
 * it — the composer already pointed at this chi and the memories written
 * for it alone. Someone in the house but not in the chi sees the name and
 * the way in (claim your seat on the tree, or a keeper's word), never the
 * memories: the backend answers 403 and the page does not ask. The rail is
 * who is in it and why, the chi keeper's folded tools, and the giỗ of the
 * people it seats.
 *
 * Visiting is cheap and per-house, like the family page: the list, the
 * seats and the feed are all read with THIS house's own token.
 */

import '@/app/vietfam.css'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useHouses } from '@/hooks/use-houses'
import { useBranch, useBranchFeed, useHouseBranches } from '@/hooks/use-branches'
import { useHouseNames } from '@/hooks/use-merged-feed'
import { useMyName } from '@/hooks/use-user'
import { givenName } from '@/lib/home/greeting'
import { ComposeBar, MemoryCard } from '@/components/home/feed-cards'
import { ChiHeader } from '@/components/chi/chi-header'
import { ChiKeeperTools } from '@/components/chi/chi-keeper-tools'
import { ChiMembersCard } from '@/components/chi/chi-members-card'
import { FamilyGio } from '@/components/family/family-gio'
import { t } from '@/lib/i18n'

const QUIET_LINE = {
  fontFamily: 'var(--vf-font-display)',
  fontStyle: 'italic',
  fontSize: 14,
  color: 'var(--vf-fg-3)',
} as const

const CARD_STYLE = {
  background: '#fff',
  border: '1px solid var(--vf-border)',
  borderRadius: 12,
  boxShadow: 'var(--vf-shadow-xs)',
  padding: '22px 20px',
} as const

function Missing({
  title,
  body,
  href,
  back,
}: {
  title: string
  body: string
  href: string
  back: string
}) {
  return (
    <div className="vietfam" style={{ borderRadius: 16, padding: '40px 24px 56px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center' }}>
        <h1 className="vf-display" style={{ fontSize: 32, margin: '0 0 12px' }}>
          {title}
        </h1>
        <p style={{ ...QUIET_LINE, fontSize: 15 }}>{body}</p>
        <Link
          href={href}
          className="vf-btn vf-btn-secondary"
          style={{ fontSize: 13, textDecoration: 'none' }}
        >
          {back}
        </Link>
      </div>
    </div>
  )
}

export default function ChiPage() {
  const params = useParams<{ houseId: string; chiId: string }>()
  const houseId = params?.houseId ?? ''
  const chiId = params?.chiId ?? ''
  const { houses, activeId } = useHouses()
  const house = houses.find((h) => h.id === houseId) ?? null
  const list = useHouseBranches(houseId)
  const chi = list.data?.find((b) => b.id === chiId) ?? null
  const isMember = chi?.isMember ?? false
  const isAdmin = chi?.isAdmin ?? false
  const detail = useBranch(houseId, chiId, isMember || isAdmin)
  const feed = useBranchFeed(houseId, chiId, isMember)
  const nameOf = useHouseNames(houseId)
  const myName = useMyName()

  if (!house) {
    return (
      <Missing
        title={t('Not one of your families')}
        body={t(
          "This family space isn't signed in on this device. Join it with an invite link, or add it from the family menu."
        )}
        href="/home"
        back={t('← Back home')}
      />
    )
  }
  if (!chi) {
    if (list.isLoading) {
      return (
        <div className="vietfam" style={{ borderRadius: 16, padding: '40px 24px' }}>
          <div style={QUIET_LINE}>{t('Opening the chi…')}</div>
        </div>
      )
    }
    return (
      <Missing
        title={t('No such chi here')}
        body={t("This chi may have been deleted, or the link is not one of {family}'s.", {
          family: house.label,
        })}
        href={`/family/${house.id}`}
        back={t('← Back to {family}', { family: house.label })}
      />
    )
  }

  const isActive = house.id === activeId
  const anchorName = nameOf(chi.anchorPersonHandle)

  return (
    <div className="vietfam" style={{ borderRadius: 16 }}>
      <div className="vf-home">
        <main style={{ display: 'flex', flexDirection: 'column', gap: 26, minWidth: 0 }}>
          <ChiHeader house={house} chi={chi} anchorName={anchorName} />

          {isMember ? (
            <div>
              <ComposeBar
                givenName={myName ? givenName(myName) : undefined}
                targetHouseId={house.id}
                targetBranchId={chi.id}
                prompt={t('Share a memory with {chi}…', { chi: chi.name })}
              />
              {feed.isLoading ? (
                <div style={QUIET_LINE}>{t("Gathering this chi's memories…")}</div>
              ) : feed.isError ? (
                <div style={QUIET_LINE}>
                  {t('{chi} could not be reached. Its memories will return when it can.', {
                    chi: chi.name,
                  })}
                </div>
              ) : feed.posts.length === 0 ? (
                <div style={CARD_STYLE}>
                  <p className="vf-lede" style={{ fontSize: 17, margin: 0 }}>
                    {t("Nothing here yet — this is where {chi}'s memories will gather.", {
                      chi: chi.name,
                    })}
                  </p>
                  <p style={{ fontSize: 13, color: 'var(--vf-fg-3)', margin: '8px 0 0' }}>
                    {t('Only the chi reads what is written here.')}
                  </p>
                </div>
              ) : (
                feed.posts.map((post) => (
                  <MemoryCard
                    key={post.id}
                    post={post}
                    showHouseTag={false}
                    showBranchTag={false}
                  />
                ))
              )}
            </div>
          ) : (
            <div style={CARD_STYLE}>
              <p className="vf-lede" style={{ fontSize: 17, margin: 0 }}>
                {t("You're not in {chi}.", { chi: chi.name })}
              </p>
              <p style={{ fontSize: 13, color: 'var(--vf-fg-3)', margin: '8px 0 16px' }}>
                {t(
                  'A chi is entered from the tree: claim your place in {family} and, if it stands under {anchor}, the door opens. A keeper of the chi can also let you in.',
                  { family: house.label, anchor: anchorName }
                )}
              </p>
              <Link
                href={`/family/${house.id}`}
                className="vf-btn vf-btn-secondary"
                style={{ fontSize: 13, textDecoration: 'none' }}
              >
                {t('Claim your place')}
              </Link>
            </div>
          )}
        </main>

        <aside className="vf-home-rail">
          {detail.data ? (
            <ChiMembersCard houseId={house.id} detail={detail.data} canCorrect={isAdmin} />
          ) : null}
          {isAdmin ? (
            <ChiKeeperTools
              house={house}
              chi={chi}
              detail={detail.data}
              anchorName={anchorName}
              isActive={isActive}
            />
          ) : null}
          {detail.data ? (
            <>
              <div className="vf-rail-zone-label">{t('· Remembrance')}</div>
              <FamilyGio
                houseId={house.id}
                seats={detail.data.people}
                label={t('Giỗ · in this chi')}
              />
            </>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
