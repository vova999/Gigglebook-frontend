'use client'

/**
 * "You in this family" — the identity section of a family page.
 *
 * The journey's step 2: recognized (targeted invite) → nothing to do here;
 * otherwise find yourself and claim; otherwise declare yourself to the
 * keeper ("I'm not in the tree yet"). Keepers additionally see the queue of
 * placement requests waiting for a person record.
 */

import { useState } from 'react'
import Link from 'next/link'
import { usePermission } from '@/contexts/auth-context'
import { useHandleNames, useTaggablePeople, type TaggablePerson } from '@/hooks/use-home-data'
import {
  useClaimPerson,
  useMyClaim,
  usePlacementQueue,
  useRequestPlacement,
  useResolvePlacement,
} from '@/hooks/use-identity'
import { isIdentityAvailable } from '@/lib/api/social/identity-claims'
import { createRecoveryCode } from '@/lib/api/social/membership'
import { PersonTagPicker } from '@/components/home/person-tag-picker'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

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

const RELATIONS = [
  { value: 'child-of', label: 'Con của (child of)' },
  { value: 'married-to', label: 'Vợ/chồng của (married to)' },
  { value: 'sibling-of', label: 'Anh/chị/em của (sibling of)' },
  { value: 'other', label: 'Khác (other)' },
]

function PlacementForm({ onDone }: { onDone: () => void }) {
  const requestPlacement = useRequestPlacement()
  const [fullName, setFullName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [relation, setRelation] = useState('child-of')
  const [anchor, setAnchor] = useState<TaggablePerson[]>([])

  const submit = () => {
    if (!fullName.trim()) return
    requestPlacement.mutate(
      {
        fullName: fullName.trim(),
        birthDate: birthDate.trim() || undefined,
        relation,
        anchorHandle: anchor[0]?.handle,
        anchorLabel: anchor[0]?.name,
      },
      { onSuccess: onDone }
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
      <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
        Your full name
        <Input style={{ marginTop: 4 }} value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </label>
      <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
        Born (optional — any way you&apos;d say it)
        <Input
          style={{ marginTop: 4 }}
          placeholder="12/11/1994"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
        />
      </label>
      <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
        Who are you to this family?
        <select
          value={relation}
          onChange={(e) => setRelation(e.target.value)}
          style={{
            display: 'block',
            width: '100%',
            marginTop: 4,
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid var(--vf-border)',
            background: '#fff',
            fontSize: 13,
          }}
        >
          {RELATIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <PersonTagPicker
        label="…of whom?"
        selected={anchor}
        onChange={(people) => setAnchor(people.slice(-1))}
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button type="button" className="vf-btn vf-btn-ghost" style={{ fontSize: 12 }} onClick={onDone}>
          Cancel
        </button>
        <button
          type="button"
          className="vf-btn vf-btn-primary"
          style={{ fontSize: 12 }}
          disabled={!fullName.trim() || requestPlacement.isPending}
          onClick={submit}
        >
          {requestPlacement.isPending ? 'Sending…' : 'Send to the keeper'}
        </button>
      </div>
    </div>
  )
}

function KeeperQueue() {
  const queue = usePlacementQueue(true)
  const resolve = useResolvePlacement()
  const requests = queue.data ?? []
  if (requests.length === 0) return null

  return (
    <div style={CARD_STYLE}>
      <div style={LABEL_STYLE}>Waiting for a place in the tree</div>
      {requests.map((request) => (
        <div
          key={request.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '10px 0',
            borderBottom: '1px solid var(--vf-divider, rgba(0,0,0,0.05))',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, color: 'var(--vf-fg-1)', fontWeight: 500 }}>
              {request.fullName}
              {request.birthDate ? (
                <span style={{ fontWeight: 400, color: 'var(--vf-fg-3)' }}> · {request.birthDate}</span>
              ) : null}
            </div>
            <div style={{ fontSize: 12, color: 'var(--vf-fg-3)' }}>
              {request.requestedBy} says: {request.relation ?? 'related'}
              {request.anchorLabel ? ` ${request.anchorLabel}` : ''}
              {request.note ? ` — “${request.note}”` : ''}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flex: '0 0 auto' }}>
            <button
              type="button"
              className="vf-btn vf-btn-secondary"
              style={{ fontSize: 11 }}
              title="After you add their person record in the tree"
              disabled={resolve.isPending}
              onClick={() => resolve.mutate({ id: request.id, status: 'done' })}
            >
              Added
            </button>
            <button
              type="button"
              className="vf-btn vf-btn-ghost"
              style={{ fontSize: 11 }}
              disabled={resolve.isPending}
              onClick={() => resolve.mutate({ id: request.id, status: 'dismissed' })}
            >
              Dismiss
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

/** Keeper lever: mint a one-time password-reset link for a locked-out member. */
function KeeperRecovery() {
  const [email, setEmail] = useState('')
  const [link, setLink] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const mint = async () => {
    setBusy(true)
    try {
      const result = await createRecoveryCode(email.trim())
      setLink(`${window.location.origin}/reset/${result.code}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create a reset link')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={CARD_STYLE}>
      <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>Help someone back in</div>
      {link ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Input readOnly value={link} onFocus={(e) => e.target.select()} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11.5, color: 'var(--vf-fg-4)' }}>
              One-time link, lives 24h — send it to them yourself.
            </span>
            <button
              type="button"
              className="vf-btn vf-btn-primary"
              style={{ fontSize: 12 }}
              onClick={async () => {
                await navigator.clipboard.writeText(link)
                toast.success('Reset link copied')
              }}
            >
              Copy
            </button>
          </div>
          <button
            type="button"
            style={{
              alignSelf: 'flex-start',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              fontSize: 12,
              color: 'var(--vf-fg-4)',
              textDecoration: 'underline',
              textUnderlineOffset: 3,
            }}
            onClick={() => {
              setLink(null)
              setEmail('')
            }}
          >
            help someone else
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8 }}>
          <Input
            type="email"
            placeholder="Their account email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            type="button"
            className="vf-btn vf-btn-secondary"
            style={{ fontSize: 12, whiteSpace: 'nowrap' }}
            disabled={busy || !email.includes('@')}
            onClick={mint}
          >
            {busy ? '…' : 'Reset link'}
          </button>
        </div>
      )}
    </div>
  )
}

export function IdentityHub({ isActiveHouse }: { isActiveHouse: boolean }) {
  const available = isIdentityAvailable()
  const { myPersonHandle } = useMyClaim()
  const nameOf = useHandleNames()
  const { people } = useTaggablePeople()
  const claim = useClaimPerson()
  const canManage = usePermission('canManageUsers')
  const [finding, setFinding] = useState<TaggablePerson[]>([])
  const [declaring, setDeclaring] = useState(false)

  if (!available) return null

  if (!isActiveHouse) {
    return (
      <div style={{ ...CARD_STYLE, color: 'var(--vf-fg-3)', fontSize: 13 }}>
        <div style={{ ...LABEL_STYLE, marginBottom: 6 }}>You in this family</div>
        Switch into this family to manage who you are in its tree.
      </div>
    )
  }

  return (
    <>
      {canManage ? <KeeperQueue /> : null}
      {canManage ? <KeeperRecovery /> : null}
      <div style={CARD_STYLE}>
        <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>You in this family</div>

        {myPersonHandle ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14, color: 'var(--vf-fg-1)' }}>
              You are{' '}
              <Link
                href={`/people/${myPersonHandle}`}
                style={{ color: 'var(--jade-700)', fontWeight: 500, textDecoration: 'none' }}
              >
                {nameOf(myPersonHandle)}
              </Link>{' '}
              in this tree.
            </span>
            <button
              type="button"
              className="text-xs"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: 12,
                color: 'var(--vf-fg-4)',
                textDecoration: 'underline',
                textUnderlineOffset: 3,
              }}
              disabled={claim.isPending}
              onClick={() => claim.mutate(null)}
            >
              not you? release
            </button>
          </div>
        ) : declaring ? (
          <>
            <p style={{ fontSize: 13, color: 'var(--vf-fg-3)', margin: 0 }}>
              Tell the keeper who you are — they&apos;ll add you to the tree properly and
              your place will appear.
            </p>
            <PlacementForm onDone={() => setDeclaring(false)} />
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: 13, color: 'var(--vf-fg-3)', margin: 0 }}>
              Find yourself in the tree — claiming links your account to your person
              record, so the family knows who you are.
            </p>
            <PersonTagPicker
              label="Find yourself"
              selected={finding}
              onChange={(picked) => {
                const person = picked[picked.length - 1]
                setFinding([])
                if (person) claim.mutate(person.handle)
              }}
              people={people}
            />
            <button
              type="button"
              style={{
                alignSelf: 'flex-start',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 13,
                color: 'var(--vf-fg-3)',
              }}
              onClick={() => setDeclaring(true)}
            >
              I&apos;m not in the tree yet →
            </button>
          </div>
        )}
      </div>
    </>
  )
}
