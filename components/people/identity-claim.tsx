'use client'

/**
 * The identity strip on a person page — the "this is me" doorway.
 *
 * One person record, at most one member: the strip shows whose the record
 * is (you / another member / unclaimed), offers the claim, and gives the
 * keeper the release lever. Claiming a record marked deceased asks twice
 * — memory walls are for the departed; claims say "this is ME".
 */

import { useState } from 'react'
import { BadgeCheck, UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePermission } from '@/contexts/auth-context'
import { useClaimPerson, useMyClaim, useReleaseClaim, useRoster } from '@/hooks/use-identity'
import { isIdentityAvailable } from '@/lib/api/social/identity-claims'
import { t } from '@/lib/i18n'

export function IdentityClaim({
  personHandle,
  deceased,
}: {
  personHandle: string
  deceased: boolean
}) {
  const available = isIdentityAvailable()
  const { myProfile, myPersonHandle } = useMyClaim()
  const roster = useRoster()
  const canManage = usePermission('canManageUsers')
  const claim = useClaimPerson()
  const release = useReleaseClaim()
  const [confirming, setConfirming] = useState(false)

  if (!available) return null

  const holder = roster.claimOf(personHandle)
  const isMine = myPersonHandle === personHandle

  if (isMine) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: 'var(--jade-700, #2a6b4f)' }}>
          <BadgeCheck className="h-4 w-4" />
          {t('This is you')}
        </span>
        <button
          type="button"
          className="text-xs text-muted-foreground underline-offset-4 hover:underline"
          onClick={() => claim.mutate(null)}
          disabled={claim.isPending}
        >
          {t('not you? release')}
        </button>
      </div>
    )
  }

  if (holder) {
    return (
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <UserCheck className="h-4 w-4" />
          {t('This is')} <strong className="font-medium text-foreground">{holder.displayName}</strong>{' '}
          {t('here')}
        </span>
        {canManage ? (
          <button
            type="button"
            className="text-xs underline-offset-4 hover:underline"
            title={t("Keeper's lever: release a stale or mistaken claim")}
            onClick={() => release.mutate(holder.id)}
            disabled={release.isPending}
          >
            {t('release claim')}
          </button>
        ) : null}
      </div>
    )
  }

  // Unclaimed — offer the claim (two-step when the record is deceased).
  const onClaim = () => {
    if (deceased && !confirming) {
      setConfirming(true)
      return
    }
    setConfirming(false)
    claim.mutate(personHandle)
  }

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" onClick={onClaim} disabled={claim.isPending}>
        {confirming ? t('This record is marked deceased — claim anyway?') : t('This is me')}
      </Button>
      {confirming ? (
        <button
          type="button"
          className="text-xs text-muted-foreground underline-offset-4 hover:underline"
          onClick={() => setConfirming(false)}
        >
          {t('never mind')}
        </button>
      ) : myProfile && myPersonHandle ? (
        <span className="text-xs text-muted-foreground">
          {t('(claiming moves your identity here)')}
        </span>
      ) : null}
    </div>
  )
}
