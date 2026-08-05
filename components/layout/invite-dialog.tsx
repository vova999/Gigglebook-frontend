'use client'

/**
 * "Invite family" — mint a group-style invite link for the ACTIVE house.
 * Owner-only (the backend verifies via the Gramps token's permissions).
 * The link is the capability: send it on Zalo/Messenger; whoever opens it
 * signs into (or creates) their ONE VietFam account and joins.
 */

import { useState } from 'react'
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
import { createInvite, isMembershipAvailable } from '@/lib/api/social/membership'
import { getActiveHouse } from '@/lib/auth/sessions'
import { PersonTagPicker } from '@/components/home/person-tag-picker'
import type { TaggablePerson } from '@/hooks/use-home-data'

const ROLES = [
  { value: 1, label: 'Member — can view' },
  { value: 3, label: 'Editor — can add & edit' },
  { value: 4, label: 'Owner — can manage the family' },
]

export function InviteDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const canInvite = usePermission('canManageUsers')
  const [label, setLabel] = useState('')
  const [role, setRole] = useState(1)
  const [forPerson, setForPerson] = useState<TaggablePerson[]>([])
  const [link, setLink] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const familyDefault = getActiveHouse()?.label ?? 'Our family'
  const target = forPerson[0] ?? null

  const mint = async () => {
    setBusy(true)
    try {
      const invite = await createInvite(
        label.trim() || familyDefault,
        role,
        target ? { handle: target.handle, label: target.name } : null
      )
      setLink(`${window.location.origin}/invite/${invite.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the invite')
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    if (!link) return
    await navigator.clipboard.writeText(link)
    toast.success('Invite link copied')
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
            Invite family
          </DialogTitle>
          <DialogDescription
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 14,
              color: 'var(--vf-fg-3)',
            }}
          >
            Share one link. They sign in with their own VietFam account — this family appears
            beside any others they belong to.
          </DialogDescription>
        </DialogHeader>

        {!isMembershipAvailable() ? (
          <p style={{ fontSize: 13, color: 'var(--vf-fg-3)' }}>
            Invites need the social backend — it isn&apos;t configured in this build.
          </p>
        ) : !canInvite ? (
          <p style={{ fontSize: 13, color: 'var(--vf-fg-3)' }}>
            Only a family owner can create invites. Ask the keeper of this tree.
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
                Copy link
              </button>
            </div>
            <p style={{ fontSize: 12, color: 'var(--vf-fg-4)', margin: 0 }}>
              Anyone with this link can join until you revoke it. Treat it like a group invite.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Recognition, not registration: name WHO this invite is for and
                accepting links them straight to their place in the tree. */}
            <div>
              <PersonTagPicker
                label="Who is this invite for?"
                selected={forPerson}
                onChange={(people) => setForPerson(people.slice(-1))}
              />
              <p style={{ fontSize: 11.5, color: 'var(--vf-fg-4)', margin: '6px 0 0' }}>
                {target
                  ? `Accepting will recognize them as ${target.name} in the tree.`
                  : 'Optional — pick who this invite is for, and joining links them to their record. Leave empty for a general link.'}
              </p>
            </div>
            <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
              How should this family appear to them?
              <Input
                style={{ marginTop: 6 }}
                placeholder={familyDefault}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </label>
            <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
              They join as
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
                    {r.label}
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
                {busy ? 'Creating…' : 'Create invite link'}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
