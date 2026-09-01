'use client'

/**
 * Rail · "Branches of this house" — the chi of one family, on its page.
 *
 * Every chi is listed by name for the whole house: a family knows its own
 * branches, even the ones you are not in. Yours are doorways; the others
 * are names. Founding one starts here — it needs a seat on the tree (or a
 * keeper's authority), because a chi is founded from inside it.
 */

import { useState } from 'react'
import Link from 'next/link'
import { usePermission } from '@/contexts/auth-context'
import { isChiAvailable } from '@/lib/api/social/branches'
import { setActiveHouse, type HouseSession } from '@/lib/auth/sessions'
import { useHouseBranches } from '@/hooks/use-branches'
import { useHouseMembers } from '@/hooks/use-house-members'
import { CreateChiDialog } from './create-chi-dialog'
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

const NAME_STYLE = {
  fontFamily: 'var(--vf-font-display)',
  fontWeight: 500,
  fontSize: 14.5,
  color: 'var(--vf-fg-1)',
  lineHeight: 1.2,
} as const

const META_STYLE = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 9,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: 'var(--vf-fg-3)',
  marginTop: 3,
} as const

const QUIET_STYLE = {
  fontFamily: 'var(--vf-font-display)',
  fontStyle: 'italic',
  fontSize: 13,
  color: 'var(--vf-fg-3)',
  lineHeight: 1.45,
} as const

export function ChiCard({ house, isActiveHouse }: { house: HouseSession; isActiveHouse: boolean }) {
  const [open, setOpen] = useState(false)
  const branches = useHouseBranches(house.id)
  const members = useHouseMembers(house.id)
  const canManage = usePermission('canManageUsers')

  if (!isChiAvailable()) return null

  const list = branches.data ?? []
  // Read off THIS house's roster, so the answer is right on a visited family too.
  const myHandle = members.data?.find((m) => m.isMe)?.personHandle ?? null
  const canFound = Boolean(myHandle) || (isActiveHouse && canManage)

  const found = () => {
    // The tree is read through the active family's session — step in first.
    if (!isActiveHouse) setActiveHouse(house.id)
    setOpen(true)
  }

  return (
    <div style={CARD_STYLE}>
      <div style={{ ...LABEL_STYLE, marginBottom: 4 }}>{t('Branches of this house')}</div>

      {list.map((chi, index) => {
        const inner = (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '10px 0',
              borderTop: index === 0 ? 'none' : '1px dotted var(--vf-border)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={NAME_STYLE}>{chi.name}</div>
              <div style={META_STYLE}>
                {t('{n} people', { n: chi.peopleCount })}
                {chi.isMember ? ` · ${t('you are in')}` : ''}
              </div>
            </div>
            {chi.isMember || chi.isAdmin ? (
              <span style={{ color: 'var(--vf-fg-4)', fontSize: 14 }}>›</span>
            ) : null}
          </div>
        )
        return chi.isMember || chi.isAdmin ? (
          <Link
            key={chi.id}
            href={`/family/${house.id}/chi/${chi.id}`}
            style={{ textDecoration: 'none', display: 'block' }}
          >
            {inner}
          </Link>
        ) : (
          <div key={chi.id}>{inner}</div>
        )
      })}

      {list.length === 0 ? (
        <div style={{ ...QUIET_STYLE, padding: '8px 0' }}>
          {branches.isLoading
            ? t('Reading the record…')
            : t(
                'No chi yet. A chi is one branch of the family — everyone under one ancestor — and what is written for it stays inside it.'
              )}
        </div>
      ) : null}

      {canFound ? (
        <button
          type="button"
          className="vf-btn vf-btn-ghost"
          style={{ fontSize: 13, marginTop: 8, padding: '6px 10px' }}
          onClick={found}
        >
          {t('+ Found a chi')}
        </button>
      ) : members.data ? (
        <div style={{ ...QUIET_STYLE, fontSize: 12.5, marginTop: 8 }}>
          {t('Claim your place in the tree to found a chi.')}
        </div>
      ) : null}

      <CreateChiDialog
        open={open}
        onOpenChange={setOpen}
        house={house}
        myPersonHandle={myHandle}
        canManage={isActiveHouse && canManage}
      />
    </div>
  )
}
