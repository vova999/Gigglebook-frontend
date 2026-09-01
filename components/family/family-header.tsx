'use client'

/**
 * The family's face at the top of its page: the cover photo (shared by the
 * whole family, keeper-set), the name (renameable — how it appears on this
 * device), the invite, who is here (a stack of member faces), how alive
 * the record is (people, last memory), and the doorways into this family's
 * own tree, people, photos and map.
 *
 * The doorway chips are the page's honest context switch: they make this
 * family the active one AND go — unlike visiting this page, which never
 * disturbs the active context.
 *
 * The double rule underneath is the gia phả ledger line: the header is the
 * family's entry in the register, the feed below is its running record.
 */

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Pencil } from 'lucide-react'
import { usePermission } from '@/contexts/auth-context'
import { renameHouse, type HouseSession } from '@/lib/auth/sessions'
import { useCrossHouseNav } from '@/hooks/use-houses'
import { useHouseCover } from '@/hooks/use-house-cover'
import { whenLabel } from '@/lib/home/social-labels'
import type { MemberInfo } from '@/lib/api/social/membership'
import { mediaUrl } from '@/lib/api/social/media-url'
import { GradientAvatar, SectionMark } from '@/components/home/primitives'
import { Input } from '@/components/ui/input'
import { t } from '@/lib/i18n'

const MONO_META = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 10,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: 'var(--vf-fg-3)',
} as const

const FACE_SHOWN = 6

/** Overlapping member faces; the family's people, not a count. */
function FaceStack({ members }: { members: MemberInfo[] }) {
  const shown = members.slice(0, FACE_SHOWN)
  const rest = members.length - shown.length
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center' }}>
      {shown.map((member, index) => (
        <GradientAvatar
          key={member.membershipId}
          size={28}
          name={member.displayName}
          src={member.avatarUrl}
          style={{
            marginLeft: index === 0 ? 0 : -8,
            boxShadow: '0 0 0 2px var(--vf-bg)',
          }}
        />
      ))}
      {rest > 0 ? (
        <span
          style={{
            width: 28,
            height: 28,
            borderRadius: '50%',
            marginLeft: -8,
            background: 'var(--paper-100)',
            boxShadow: '0 0 0 2px var(--vf-bg)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 10,
            color: 'var(--vf-fg-2)',
            flex: '0 0 auto',
          }}
        >
          +{rest}
        </span>
      ) : null}
    </span>
  )
}

const DOORWAYS = [
  { label: 'Family Tree', path: '/tree' },
  { label: 'People', path: '/people' },
  { label: 'Photos', path: '/media' },
  { label: 'Map', path: '/map' },
]

export function FamilyHeader({
  house,
  isActive,
  members,
  peopleCount,
  lastPostAt,
  feedReady,
  onInvite,
}: {
  house: HouseSession
  isActive: boolean
  /** Undefined while loading; null when this house keeps no member rows. */
  members: MemberInfo[] | null | undefined
  /** People in this family's tree; null while unknown. */
  peopleCount: number | null
  /** ISO time of the newest memory; null when nothing is written. */
  lastPostAt: string | null
  /** The feed has answered — "nothing written yet" is a fact, not a guess. */
  feedReady: boolean
  onInvite: () => void
}) {
  const goToHouse = useCrossHouseNav()
  const canManage = usePermission('canManageUsers')
  const [editingName, setEditingName] = useState<string | null>(null)

  const { coverUrl, ready: coverReady, change: changeCover } = useHouseCover(house.id)
  const coverSrc = mediaUrl(coverUrl)
  const coverInput = useRef<HTMLInputElement>(null)
  const [removeArmed, setRemoveArmed] = useState(false)
  // The cover is the family's shared face; like the other levers, dressing
  // it is offered only where it acts — the active house, by its keeper.
  const canDress = isActive && canManage

  const saveName = () => {
    const name = editingName?.trim()
    if (name && name !== house.label) {
      renameHouse(house.id, name)
      toast.success(t('Family renamed'))
    }
    setEditingName(null)
  }

  // The register line: only what the record actually knows.
  const facts: string[] = []
  if (members && members.length > 0) {
    facts.push(
      members.length === 1 ? t('1 member') : t('{n} members', { n: members.length })
    )
  }
  if (peopleCount !== null && peopleCount > 0) {
    facts.push(t('{n} in the tree', { n: peopleCount }))
  }
  if (lastPostAt) {
    facts.push(t('last memory {when}', { when: whenLabel(lastPostAt) }))
  } else if (feedReady) {
    facts.push(t('nothing written yet'))
  }

  return (
    <header style={{ borderBottom: '3px double var(--vf-border-rule)', paddingBottom: 18 }}>
      {canDress ? (
        <input
          ref={coverInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) changeCover.mutate(file)
            e.target.value = ''
          }}
        />
      ) : null}
      {coverSrc ? (
        <div
          style={{
            position: 'relative',
            marginBottom: 16,
            borderRadius: 10,
            overflow: 'hidden',
            border: '1px solid var(--vf-border)',
          }}
        >
          {/* Decorative — the family is named right below it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverSrc}
            alt=""
            style={{
              display: 'block',
              width: '100%',
              aspectRatio: '8 / 3',
              maxHeight: 280,
              objectFit: 'cover',
            }}
          />
          {canDress ? (
            <div style={{ position: 'absolute', right: 10, bottom: 10, display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="vf-btn vf-btn-secondary"
                style={{ fontSize: 11 }}
                disabled={changeCover.isPending}
                onClick={() => coverInput.current?.click()}
              >
                {t('Change cover')}
              </button>
              <button
                type="button"
                className="vf-btn vf-btn-secondary"
                style={{ fontSize: 11 }}
                disabled={changeCover.isPending}
                onClick={() => {
                  if (removeArmed) {
                    changeCover.mutate(null, { onSettled: () => setRemoveArmed(false) })
                  } else {
                    setRemoveArmed(true)
                  }
                }}
              >
                {removeArmed ? t('Sure? Take it down') : t('Remove')}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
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
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', paddingBottom: 6 }}>
          {/* Inviting is a per-family act — it lives here, where the
              family is named on the page, not in the global bar. */}
          <button
            type="button"
            className="vf-btn vf-btn-secondary"
            style={{ fontSize: 12 }}
            onClick={onInvite}
          >
            {t('Invite to {family}', { family: house.label })}
          </button>
          {canDress && coverReady && !coverSrc ? (
            <button
              type="button"
              className="vf-btn vf-btn-ghost"
              style={{ fontSize: 12 }}
              disabled={changeCover.isPending}
              onClick={() => coverInput.current?.click()}
            >
              {changeCover.isPending ? t('Uploading…') : t('Add a cover photo')}
            </button>
          ) : null}
          {isActive ? (
            <span style={{ ...MONO_META, color: 'var(--jade-700)' }}>
              {t("· you're browsing this one")}
            </span>
          ) : null}
        </div>
      </div>

      {members?.length || facts.length > 0 ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginTop: 12,
          }}
        >
          {members && members.length > 0 ? <FaceStack members={members} /> : null}
          {facts.length > 0 ? <span style={MONO_META}>{facts.join(' · ')}</span> : null}
        </div>
      ) : null}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          marginTop: 14,
        }}
      >
        <span style={{ ...MONO_META, fontSize: 9, color: 'var(--bronze-500)' }}>
          {t('Step into')}
        </span>
        {DOORWAYS.map((door) => (
          <button
            key={door.path}
            type="button"
            className="vf-chip"
            onClick={() => goToHouse(house.id, door.path)}
          >
            {t(door.label)}
          </button>
        ))}
      </div>
    </header>
  )
}
