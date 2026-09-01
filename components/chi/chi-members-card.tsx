'use client'

/**
 * "Who is in this chi" — and, for its keeper, why.
 *
 * Nobody is listed by a name the server stored: each row is the house's
 * member roster read against the chi's seats and the keeper's corrections
 * (lib/home/chi-members.ts, the same rule the backend applies). So a keeper
 * can see WHY someone is in or out — seated by the tree, let in, kept out,
 * or simply not under this ancestor — and correct it with one lever:
 * `Let in` for the unclaimed uncle, `Keep out` for the estranged cousin,
 * `Undo` to let the tree speak again. Seats nobody has claimed are named
 * quietly at the bottom: the chi is waiting for them.
 */

import { useHouseMembers } from '@/hooks/use-house-members'
import { useHouseNames } from '@/hooks/use-merged-feed'
import { useBranchOverride } from '@/hooks/use-branches'
import { resolveChiMembers, type ChiMemberRow } from '@/lib/home/chi-members'
import type { BranchDetail, BranchOverrideMode } from '@/types/social'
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

const QUIET_STYLE = {
  fontFamily: 'var(--vf-font-display)',
  fontStyle: 'italic',
  fontSize: 13,
  color: 'var(--vf-fg-3)',
  lineHeight: 1.45,
} as const

function reasonOf(row: ChiMemberRow): string | null {
  switch (row.source) {
    case 'add':
      return t('let in by a keeper')
    case 'remove':
      return t('kept out by a keeper')
    case 'none':
      return t('not under this ancestor')
    default:
      return null
  }
}

/** What the lever does next: the keeper's word, or the tree's. */
function leverOf(row: ChiMemberRow): { label: string; mode: BranchOverrideMode | null } {
  switch (row.source) {
    case 'tree':
      return { label: t('Keep out'), mode: 'remove' }
    case 'none':
      return { label: t('Let in'), mode: 'add' }
    default:
      return { label: t('Undo'), mode: null }
  }
}

export function ChiMembersCard({
  houseId,
  detail,
  canCorrect,
}: {
  houseId: string
  detail: BranchDetail
  /** The chi's keeper or a house keeper — shows the levers and the outsiders. */
  canCorrect: boolean
}) {
  const members = useHouseMembers(houseId)
  const nameOf = useHouseNames(houseId)
  const override = useBranchOverride()
  const { rows, treeOnlyHandles } = resolveChiMembers(detail, members.data ?? [])
  const inside = rows.filter((row) => row.isMember)
  const outside = rows.filter((row) => !row.isMember)

  const Row = ({ row }: { row: ChiMemberRow }) => {
    const reason = reasonOf(row)
    const lever = leverOf(row)
    return (
      <div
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
          name={row.member.displayName}
          src={row.member.avatarUrl}
          mine={row.member.isMe}
        />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 13.5, color: 'var(--vf-fg-1)', fontWeight: 500 }}>
            {row.member.displayName}
            {row.member.isMe ? (
              <span style={{ fontWeight: 400, color: 'var(--vf-fg-4)' }}> · {t('you')}</span>
            ) : null}
          </div>
          {reason ? <div style={{ fontSize: 12, color: 'var(--vf-fg-3)' }}>{reason}</div> : null}
        </div>
        {canCorrect ? (
          <button
            type="button"
            className="vf-btn vf-btn-ghost"
            style={{ fontSize: 11, flex: '0 0 auto' }}
            disabled={override.isPending}
            onClick={() =>
              override.mutate({
                houseId,
                branchId: detail.id,
                username: row.member.username,
                mode: lever.mode,
              })
            }
          >
            {lever.label}
          </button>
        ) : null}
      </div>
    )
  }

  const unclaimed = treeOnlyHandles.map(nameOf)
  const shown = unclaimed.slice(0, 4)
  const more = unclaimed.length - shown.length

  return (
    <div style={CARD_STYLE}>
      <div style={{ ...LABEL_STYLE, marginBottom: 4 }}>{t('Who is in this chi')}</div>
      {inside.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {inside.map((row) => (
            <Row key={row.member.membershipId} row={row} />
          ))}
        </div>
      ) : (
        <div style={{ ...QUIET_STYLE, padding: '8px 0' }}>
          {members.isLoading
            ? t('Reading the roster…')
            : t('Nobody with an account yet — the seats are on the tree, waiting to be claimed.')}
        </div>
      )}

      {canCorrect && outside.length > 0 ? (
        <>
          <div style={{ ...LABEL_STYLE, margin: '14px 0 4px' }}>
            {t('In the house, not in the chi')}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {outside.map((row) => (
              <Row key={row.member.membershipId} row={row} />
            ))}
          </div>
        </>
      ) : null}

      {unclaimed.length > 0 ? (
        <div style={{ ...QUIET_STYLE, marginTop: 10, fontSize: 12.5 }}>
          {t('{n} seats not yet claimed: {names}', {
            n: unclaimed.length,
            names:
              more > 0 ? `${shown.join(', ')} ${t('and {n} more', { n: more })}` : shown.join(', '),
          })}
        </div>
      ) : null}
    </div>
  )
}
