'use client'

/**
 * "Invite family" — mint a group-style invite link for the ACTIVE house.
 * Owner-only (the backend verifies via the Gramps token's permissions).
 * The link is the capability: send it on Zalo/Messenger; whoever opens it
 * signs into (or creates) their ONE VietFam account and joins.
 */

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { usePermission } from '@/contexts/auth-context'
import {
  createInvite,
  isMembershipAvailable,
  listInvites,
  revokeInvite,
  type InvitePreview,
} from '@/lib/api/social/membership'
import { getActiveHouse } from '@/lib/auth/sessions'
import { PersonTagPicker } from '@/components/home/person-tag-picker'
import type { TaggablePerson } from '@/hooks/use-home-data'
import { t } from '@/lib/i18n'

// English labels are the translation keys; the <option> renders `t(r.label)`.
const ROLES = [
  { value: 1, label: 'Member — can view' },
  { value: 3, label: 'Editor — can add & edit' },
  { value: 4, label: 'Owner — can manage the family' },
]

// A forwarded Zalo message outlives the moment it was sent — links default
// to a month, and "until revoked" is a choice, not the accident.
const LIFETIMES = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 0, label: 'Until revoked' },
]

const ROLE_SHORT: Record<number, string> = {
  1: 'member',
  2: 'contributor',
  3: 'editor',
  4: 'owner',
}

function stillOpen(invite: InvitePreview): boolean {
  if (invite.revoked) return false
  if (invite.expiresAt && new Date(invite.expiresAt).getTime() < Date.now()) return false
  return true
}

/** The keeper's ledger: every link still able to admit someone, closable. */
function ActiveInvites() {
  const queryClient = useQueryClient()
  const invites = useQuery({ queryKey: ['invites'], queryFn: listInvites })

  const revoke = useMutation({
    mutationFn: (id: string) => revokeInvite(id),
    onSuccess: () => {
      toast.success(t('Invite revoked — the link no longer works'))
      void queryClient.invalidateQueries({ queryKey: ['invites'] })
    },
    onError: (error: Error) => toast.error(error.message || t('Could not revoke the invite')),
  })

  const open = (invites.data ?? []).filter(stillOpen)
  if (invites.isLoading || open.length === 0) return null

  return (
    <div style={{ borderTop: '1px solid var(--vf-border)', paddingTop: 10, marginTop: 2 }}>
      <div style={{ fontSize: 12, color: 'var(--vf-fg-2)', marginBottom: 6 }}>
        {t("Links you've shared")}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 180, overflowY: 'auto' }}>
        {open.map((invite) => (
          <div
            key={invite.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              fontSize: 12,
            }}
          >
            <div style={{ minWidth: 0, color: 'var(--vf-fg-2)' }}>
              <span style={{ fontWeight: 500 }}>
                {invite.personLabel
                  ? t('for {name}', { name: invite.personLabel })
                  : t(ROLE_SHORT[invite.role] ?? 'member')}
              </span>{' '}
              <span style={{ color: 'var(--vf-fg-4)' }}>
                · {t('{count} joined', { count: invite.uses })} ·{' '}
                {invite.expiresAt
                  ? t('lasts until {date}', {
                      date: new Date(invite.expiresAt).toLocaleDateString(),
                    })
                  : t('no expiry')}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6, flex: '0 0 auto' }}>
              <button
                type="button"
                className="vf-btn vf-btn-ghost"
                style={{ fontSize: 11 }}
                onClick={async () => {
                  await navigator.clipboard.writeText(
                    `${window.location.origin}/invite/${invite.id}`
                  )
                  toast.success(t('Invite link copied'))
                }}
              >
                {t('Copy link')}
              </button>
              <button
                type="button"
                className="vf-btn vf-btn-secondary"
                style={{ fontSize: 11 }}
                disabled={revoke.isPending}
                onClick={() => revoke.mutate(invite.id)}
              >
                {t('Revoke')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function InviteDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const canInvite = usePermission('canManageUsers')
  const queryClient = useQueryClient()
  const [label, setLabel] = useState('')
  const [role, setRole] = useState(1)
  const [lifetime, setLifetime] = useState(30)
  const [forPerson, setForPerson] = useState<TaggablePerson[]>([])
  const [link, setLink] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const familyDefault = getActiveHouse()?.label ?? t('Our family')
  const target = forPerson[0] ?? null

  const mint = async () => {
    setBusy(true)
    try {
      const invite = await createInvite(
        label.trim() || familyDefault,
        role,
        target ? { handle: target.handle, label: target.name } : null,
        lifetime || null
      )
      setLink(`${window.location.origin}/invite/${invite.id}`)
      void queryClient.invalidateQueries({ queryKey: ['invites'] })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not create the invite'))
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    if (!link) return
    await navigator.clipboard.writeText(link)
    toast.success(t('Invite link copied'))
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) {
          setLink(null)
          setForPerson([])
        }
      }}
    >
      <DialogContent className="vietfam sm:max-w-[440px]" style={{ background: 'var(--paper-0)' }}>
        <DialogHeader>
          <DialogTitle
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontWeight: 500,
              fontSize: 24,
              color: 'var(--vf-fg-1)',
            }}
          >
            {t('Invite family')}
          </DialogTitle>
          <DialogDescription
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 14,
              color: 'var(--vf-fg-3)',
            }}
          >
            {t('Share one link. They sign in with their own VietFam account — this family appears beside any others they belong to.')}
          </DialogDescription>
        </DialogHeader>

        {!isMembershipAvailable() ? (
          <p style={{ fontSize: 13, color: 'var(--vf-fg-3)' }}>
            {t("Invites need the social backend — it isn't configured in this build.")}
          </p>
        ) : !canInvite ? (
          <p style={{ fontSize: 13, color: 'var(--vf-fg-3)' }}>
            {t('Only a family owner can create invites. Ask the keeper of this tree.')}
          </p>
        ) : link ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Input readOnly value={link} onFocus={(e) => e.target.select()} />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="vf-btn vf-btn-primary"
                style={{ fontSize: 13 }}
                onClick={copy}
              >
                {t('Copy link')}
              </button>
            </div>
            <p style={{ fontSize: 12, color: 'var(--vf-fg-4)', margin: 0 }}>
              {lifetime
                ? t('Anyone with this link can join until it expires — or until you revoke it below.')
                : t('Anyone with this link can join until you revoke it. Treat it like a group invite.')}
            </p>
            <ActiveInvites />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Recognition, not registration: name WHO this invite is for and
                accepting links them straight to their place in the tree. */}
            <div>
              <PersonTagPicker
                label={t('Who is this invite for?')}
                selected={forPerson}
                onChange={(people) => setForPerson(people.slice(-1))}
              />
              <p style={{ fontSize: 11.5, color: 'var(--vf-fg-4)', margin: '6px 0 0' }}>
                {target
                  ? t('Accepting will recognize them as {name} in the tree.', { name: target.name })
                  : t('Optional — pick who this invite is for, and joining links them to their record. Leave empty for a general link.')}
              </p>
            </div>
            <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
              {t('How should this family appear to them?')}
              <Input
                style={{ marginTop: 6 }}
                placeholder={familyDefault}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </label>
            <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
              {t('They join as')}
              <select
                value={role}
                onChange={(e) => setRole(Number(e.target.value))}
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: 6,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--vf-border)',
                  background: '#fff',
                  fontSize: 13,
                }}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {t(r.label)}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
              {t('The link lasts')}
              <select
                value={lifetime}
                onChange={(e) => setLifetime(Number(e.target.value))}
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: 6,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--vf-border)',
                  background: '#fff',
                  fontSize: 13,
                }}
              >
                {LIFETIMES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {t(l.label)}
                  </option>
                ))}
              </select>
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="vf-btn vf-btn-primary"
                style={{ fontSize: 13 }}
                disabled={busy}
                onClick={mint}
              >
                {busy ? t('Creating…') : t('Create invite link')}
              </button>
            </div>
            <ActiveInvites />
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
