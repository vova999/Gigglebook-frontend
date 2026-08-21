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

// One language at a time (lib/i18n/locale.ts): these used to carry both at
// once — "Con của (child of)" — which is the app talking to itself twice.
// The English label is the key; the Vietnamese one comes from the dictionary.
const RELATIONS = [
  { value: 'child-of', label: 'Child of' },
  { value: 'married-to', label: 'Married to' },
  { value: 'sibling-of', label: 'Sibling of' },
  { value: 'other', label: 'Other' },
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
        {t('Your full name')}
        <Input style={{ marginTop: 4 }} value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </label>
      <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
        {t("Born (optional — any way you'd say it)")}
        <Input
          style={{ marginTop: 4 }}
          placeholder="12/11/1994"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
        />
      </label>
      <label style={{ fontSize: 12, color: 'var(--vf-fg-2)' }}>
        {t('Who are you to this family?')}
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
              {t(r.label)}
            </option>
          ))}
        </select>
      </label>
      <PersonTagPicker
        label={t('…of whom?')}
        selected={anchor}
        onChange={(people) => setAnchor(people.slice(-1))}
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button type="button" className="vf-btn vf-btn-ghost" style={{ fontSize: 12 }} onClick={onDone}>
          {t('Cancel')}
        </button>
        <button
          type="button"
          className="vf-btn vf-btn-primary"
          style={{ fontSize: 12 }}
          disabled={!fullName.trim() || requestPlacement.isPending}
          onClick={submit}
        >
          {requestPlacement.isPending ? t('Sending…') : t('Send to the keeper')}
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
      <div style={LABEL_STYLE}>{t('Waiting for a place in the tree')}</div>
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
              {t('{name} says:', { name: request.requestedBy })} {request.relation ?? t('related')}
              {request.anchorLabel ? ` ${request.anchorLabel}` : ''}
              {request.note ? ` — “${request.note}”` : ''}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flex: '0 0 auto' }}>
            <button
              type="button"
              className="vf-btn vf-btn-secondary"
              style={{ fontSize: 11 }}
              title={t('After you add their person record in the tree')}
              disabled={resolve.isPending}
              onClick={() => resolve.mutate({ id: request.id, status: 'done' })}
            >
              {t('Added')}
            </button>
            <button
              type="button"
              className="vf-btn vf-btn-ghost"
              style={{ fontSize: 11 }}
              disabled={resolve.isPending}
              onClick={() => resolve.mutate({ id: request.id, status: 'dismissed' })}
            >
              {t('Dismiss')}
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
      toast.error(error instanceof Error ? error.message : t('Could not create a reset link'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={CARD_STYLE}>
      <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>{t('Help someone back in')}</div>
      {link ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Input readOnly value={link} onFocus={(e) => e.target.select()} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11.5, color: 'var(--vf-fg-4)' }}>
              {t('One-time link, lives 24h — send it to them yourself.')}
            </span>
            <button
              type="button"
              className="vf-btn vf-btn-primary"
              style={{ fontSize: 12 }}
              onClick={async () => {
                await navigator.clipboard.writeText(link)
                toast.success(t('Reset link copied'))
              }}
            >
              {t('Copy')}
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
            {t('help someone else')}
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8 }}>
          <Input
            type="email"
            placeholder={t('Their account email')}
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
            {busy ? '…' : t('Reset link')}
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
  const { people, isLoading: peopleLoading } = useTaggablePeople()
  const claim = useClaimPerson()
  const canManage = usePermission('canManageUsers')
  const [finding, setFinding] = useState<TaggablePerson[]>([])
  const [declaring, setDeclaring] = useState(false)

  if (!available) return null

  if (!isActiveHouse) {
    return (
      <div style={{ ...CARD_STYLE, color: 'var(--vf-fg-3)', fontSize: 13 }}>
        <div style={{ ...LABEL_STYLE, marginBottom: 6 }}>{t('You in this family')}</div>
        {t('Switch into this family to manage who you are in its tree.')}
      </div>
    )
  }

  return (
    <>
      {canManage ? <KeeperQueue /> : null}
      {canManage ? <KeeperRecovery /> : null}
      <div style={CARD_STYLE}>
        <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>{t('You in this family')}</div>

        {myPersonHandle ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14, color: 'var(--vf-fg-1)' }}>
              {t('You are')}{' '}
              <Link
                href={`/people/${myPersonHandle}`}
                style={{ color: 'var(--jade-700)', fontWeight: 500, textDecoration: 'none' }}
              >
                {nameOf(myPersonHandle)}
              </Link>{' '}
              {t('in this tree.')}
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
              {t('not you? release')}
            </button>
          </div>
        ) : !peopleLoading && people.length === 0 && canManage ? (
          // The founder's first step: an empty tree has nobody to "find" —
          // every family starts with one person, and it's you.
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: 13, color: 'var(--vf-fg-3)', margin: 0 }}>
              {t('The tree is empty — every family tree starts with one person: you.')}
            </p>
            <Link
              href="/people/new"
              className="vf-btn vf-btn-primary"
              style={{ fontSize: 13, alignSelf: 'flex-start', textDecoration: 'none' }}
            >
              {t('Add yourself as the first person →')}
            </Link>
            <p style={{ fontSize: 12, color: 'var(--vf-fg-4)', margin: 0 }}>
              {t('Come back here after — one tap links your account to your record.')}
            </p>
          </div>
        ) : declaring ? (
          <>
            <p style={{ fontSize: 13, color: 'var(--vf-fg-3)', margin: 0 }}>
              {t("Tell the keeper who you are — they'll add you to the tree properly and your place will appear.")}
            </p>
            <PlacementForm onDone={() => setDeclaring(false)} />
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: 13, color: 'var(--vf-fg-3)', margin: 0 }}>
              {t('Find yourself in the tree — claiming links your account to your person record, so the family knows who you are.')}
            </p>
            <PersonTagPicker
              label={t('Find yourself')}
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
              {t("I'm not in the tree yet →")}
            </button>
          </div>
        )}
      </div>
    </>
  )
}
