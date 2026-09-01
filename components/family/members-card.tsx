'use client'

/**
 * "Who is in this house" — the family's member list, on the family page.
 *
 * Every house shows its faces, fetched with its OWN token — visiting Nhà
 * Ngoại shows who is there without touching the active context. The levers
 * act through the ACTIVE house's session, so they only appear when you are
 * standing in this family: a keeper's remove (undoes an invite mistake) and
 * your own leave. Your place in the tree is a quiet one-liner; releasing a
 * wrong claim lives on the person page itself, behind the name link.
 * Removal asks twice inline — no browser dialogs.
 */

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { usePermission } from '@/contexts/auth-context'
import { leaveFamily, removeMember, type MemberInfo } from '@/lib/api/social/membership'
import { getIdentity } from '@/lib/auth/identity'
import { removeHouse } from '@/lib/auth/sessions'
import { useHouseMembers } from '@/hooks/use-house-members'
import { useHandleNames } from '@/hooks/use-home-data'
import { useMyClaim } from '@/hooks/use-identity'
import { GradientAvatar } from '@/components/home/primitives'
import { t } from '@/lib/i18n'

const LABEL_STYLE = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 10,
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'var(--bronze-500)',
} as const

const CARD_STYLE = {
  background: '#fff',
  border: '1px solid var(--vf-border)',
  borderRadius: 10,
  boxShadow: 'var(--vf-shadow-xs)',
  padding: 16,
} as const

const QUIET_LINK_STYLE = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 0,
  fontSize: 12,
  textDecoration: 'underline',
  textUnderlineOffset: 3,
} as const

const ROLE_LABEL: Record<number, string> = {
  1: 'member',
  2: 'contributor',
  3: 'editor',
  4: 'keeper',
}

/**
 * Your place in this tree — one quiet line. No release lever here: a claim
 * rarely changes once made, and the person page (one click away through the
 * name) already offers "not you? release" in context.
 */
function MyPlace() {
  const { myPersonHandle } = useMyClaim()
  const nameOf = useHandleNames()

  if (!myPersonHandle) return null
  return (
    <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--vf-fg-2)' }}>
      {t('You are')}{' '}
      <Link
        href={`/people/${myPersonHandle}`}
        style={{ color: 'var(--jade-700)', fontWeight: 500, textDecoration: 'none' }}
      >
        {nameOf(myPersonHandle)}
      </Link>{' '}
      {t('in this tree.')}
    </div>
  )
}

export function MembersCard({
  isActiveHouse,
  houseId,
}: {
  isActiveHouse: boolean
  houseId: string
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const canManage = usePermission('canManageUsers')
  const [arming, setArming] = useState<string | null>(null)
  const [leaveArmed, setLeaveArmed] = useState(false)

  const members = useHouseMembers(houseId)

  const remove = useMutation({
    mutationFn: (member: MemberInfo) => removeMember(member.membershipId),
    onSuccess: (_, member) => {
      toast.success(
        t('{name} no longer has access to this family', { name: member.displayName })
      )
      setArming(null)
      void queryClient.invalidateQueries({ queryKey: ['members', houseId] })
    },
    onError: (error: Error) => toast.error(error.message || t('Could not remove them')),
  })

  const me = members.data?.find((m) => m.isMe)
  const leave = useMutation({
    mutationFn: () => leaveFamily(me!.membershipId),
    onSuccess: () => {
      // The session is for a family we no longer belong to — drop it and
      // land back on the account home.
      removeHouse(houseId)
      toast.success(t('You have left this family'))
      router.push('/login')
    },
    onError: (error: Error) => toast.error(error.message || t('Could not leave')),
  })

  // The levers act through the active session; only offer them where they act.
  const canPull = isActiveHouse

  // Pre-membership houses (raw Gramps logins) have no member rows; the card
  // then only has your own place in the tree to show — and only truthfully
  // for the active house, whose token the claim was read with.
  const roster = members.data ?? []
  const { myPersonHandle } = useMyClaim()
  if (roster.length === 0 && !(canPull && myPersonHandle)) return null

  return (
    <div style={CARD_STYLE}>
      <div style={{ ...LABEL_STYLE, marginBottom: 4 }}>
        {roster.length > 0 ? t('Who is in this house') : t('You in this family')}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {roster.map((member) => (
          <div
            key={member.membershipId}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 0',
              borderBottom: '1px dotted var(--vf-border)',
            }}
          >
            <GradientAvatar
              size={32}
              name={member.displayName}
              src={member.avatarUrl}
              mine={member.isMe}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 13.5, color: 'var(--vf-fg-1)', fontWeight: 500 }}>
                {member.displayName}
                {member.isMe ? (
                  <span style={{ fontWeight: 400, color: 'var(--vf-fg-4)' }}> · {t('you')}</span>
                ) : null}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--vf-fg-3)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {t(ROLE_LABEL[member.role] ?? 'member')}
                {member.email ? ` · ${member.email}` : ''}
              </div>
            </div>
            {canPull && canManage && !member.isMe ? (
              arming === member.membershipId ? (
                <button
                  type="button"
                  className="vf-btn vf-btn-secondary"
                  style={{ fontSize: 11, flex: '0 0 auto' }}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(member)}
                >
                  {t('Yes, remove {name}', { name: member.displayName })}
                </button>
              ) : (
                <button
                  type="button"
                  className="vf-btn vf-btn-ghost"
                  style={{ fontSize: 11, flex: '0 0 auto' }}
                  onClick={() => setArming(member.membershipId)}
                >
                  {t('Remove')}
                </button>
              )
            ) : null}
          </div>
        ))}
      </div>
      {canPull ? <MyPlace /> : null}
      {canPull && me && getIdentity() ? (
        <button
          type="button"
          style={{
            ...QUIET_LINK_STYLE,
            marginTop: 10,
            color: leaveArmed ? 'var(--vf-danger, #b3261e)' : 'var(--vf-fg-4)',
          }}
          disabled={leave.isPending}
          onClick={() => {
            if (leaveArmed) leave.mutate()
            else setLeaveArmed(true)
          }}
        >
          {leaveArmed
            ? t('Sure? You would need a new invite to return')
            : t('Leave this family')}
        </button>
      ) : null}
    </div>
  )
}
