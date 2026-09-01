'use client'

/**
 * "Keeper tools" — the rarely-pulled levers, folded shut in the rail.
 *
 * A keeper mints a password-reset link maybe twice a year; that lever must
 * exist, but it must not stand above the family's memories (where it used
 * to open the page). What needs a keeper's ATTENTION — the placement queue
 * — is not in here: a queue is a call to action and stays in the column.
 */

import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { createRecoveryCode } from '@/lib/api/social/membership'
import { Input } from '@/components/ui/input'
import { t } from '@/lib/i18n'

/** Keeper lever: mint a one-time password-reset link for a locked-out member. */
function Recovery() {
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
    <div style={{ paddingTop: 12 }}>
      <div
        style={{
          fontFamily: 'var(--vf-font-mono)',
          fontSize: 10,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: 'var(--bronze-500)',
          marginBottom: 8,
        }}
      >
        {t('Help someone back in')}
      </div>
      {link ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Input readOnly value={link} onFocus={(e) => e.target.select()} />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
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

export function KeeperTools() {
  const [open, setOpen] = useState(false)
  const Chevron = open ? ChevronDown : ChevronRight

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid var(--vf-border)',
        borderRadius: 10,
        padding: '12px 16px',
        boxShadow: 'var(--vf-shadow-xs)',
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 10,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: 'var(--bronze-500)',
          }}
        >
          {t('Keeper tools')}
        </span>
        <Chevron className="h-3.5 w-3.5" style={{ color: 'var(--vf-fg-4)' }} />
      </button>
      {open ? <Recovery /> : null}
    </div>
  )
}
