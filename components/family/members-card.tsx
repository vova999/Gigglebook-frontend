'use client'

/**
 * "Who is in this house" — the family's member list, on the family page.
 *
 * Any member sees the faces and roles. A keeper additionally holds the two
 * correction levers that used to be missing entirely: remove a member
 * (undoes an invite mistake) and, for themselves, leave. Removal asks
 * twice inline — no browser dialogs.
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { usePermission } from '@/contexts/auth-context'
import {
  isMembershipAvailable,
  leaveFamily,
  listMembers,
  removeMember,
  type MemberInfo,
} from '@/lib/api/social/membership'
import { getIdentity } from '@/lib/auth/identity'
import { mediaUrl } from '@/lib/api/social/media-url'
import { removeHouse } from '@/lib/auth/sessions'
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
  borderRadius: 12,
  boxShadow: 'var(--vf-shadow-xs)',
  padding: '16px 18px',
  marginBottom: 18,
} as const

const ROLE_LABEL: Record<number, string> = {
  1: 'member',
  2: 'contributor',
  3: 'editor',
  4: 'keeper',
}

function Face({ member }: { member: MemberInfo }) {
  const src = mediaUrl(member.avatarUrl)
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        width={32}
        height={32}
        style={{ borderRadius: '50%', objectFit: 'cover', flex: '0 0 auto' }}
      />
    )
  }
  return (
    <div
      aria-hidden
      style={{
        width: 32,
        height: 32,
        borderRadius: '50%',
        background: 'var(--paper-2, #f0ebe2)',
        color: 'var(--vf-fg-3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 13,
        fontWeight: 600,
        flex: '0 0 auto',
      }}
    >
      {member.displayName.trim().charAt(0).toUpperCase() || '·'}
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

  const members = useQuery({
    queryKey: ['members', houseId],
    queryFn: listMembers,
    enabled: isActiveHouse && isMembershipAvailable(),
  })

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

  // Pre-membership houses (raw Gramps logins) have no member rows — then
  // this card has nothing truthful to show.
  if (!isMembershipAvailable() || !isActiveHouse) return null
  if (!members.data || members.data.length === 0) return null

  return (
    <div style={CARD_STYLE}>
      <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>{t('Who is in this house')}</div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {members.data.map((member) => (
          <div
            key={member.membershipId}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 0',
              borderBottom: '1px solid var(--vf-divider, rgba(0,0,0,0.05))',
            }}
          >
            <Face member={member} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 13.5, color: 'var(--vf-fg-1)', fontWeight: 500 }}>
                {member.displayName}
                {member.isMe ? (
                  <span style={{ fontWeight: 400, color: 'var(--vf-fg-4)' }}> · {t('you')}</span>
                ) : null}
              </div>
              <div style={{ fontSize: 12, color: 'var(--vf-fg-3)' }}>
                {t(ROLE_LABEL[member.role] ?? 'member')}
                {canManage && member.email ? ` · ${member.email}` : ''}
              </div>
            </div>
            {canManage && !member.isMe ? (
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
      {me && getIdentity() ? (
        <button
          type="button"
          style={{
            marginTop: 10,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
            fontSize: 12,
            color: leaveArmed ? 'var(--vf-danger, #b3261e)' : 'var(--vf-fg-4)',
            textDecoration: 'underline',
            textUnderlineOffset: 3,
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
