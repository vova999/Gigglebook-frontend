'use client'

/**
 * Settings — how the app works for you, and nothing about who you are.
 *
 * Three kinds of settings live in three homes: the app's (language, the
 * sign-in key, this device) live HERE; who you are — photo, name, the
 * families you belong to — lives on your Profile (/profile); each family's
 * controls (invites, rename, members, your "this is me" link) live on that
 * family's page; view options (tree display) live inside the feature where
 * their effect is visible.
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { KeyRound, Languages, LogOut, Mail, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AccountPage, Section } from '@/components/account/shell'
import { changePassword, updateAccount } from '@/lib/api/social/membership'
import type { Identity } from '@/lib/auth/identity'
import { signOutEverywhere } from '@/lib/auth/tokens'
import { LOCALE_NAMES, LOCALE_TAGS, t } from '@/lib/i18n'
import { useLocale } from '@/contexts/locale-context'

// ── Sign-in: email · password ───────────────────────────────────────────────

function EmailRow({ identity, onSaved }: { identity: Identity; onSaved: (i: Identity) => void }) {
  const [editing, setEditing] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      const fresh = await updateAccount({ email: email.trim(), currentPassword: password })
      toast.success(t('Your email is updated — use it next time you sign in'))
      onSaved(fresh)
      setEditing(false)
      setEmail('')
      setPassword('')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not change your email'))
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium">{identity.account.email}</div>
          <div className="text-xs text-muted-foreground">{t('Your email — how you sign in')}</div>
        </div>
        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
          {t('Change')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="settings-email">{t('New email')}</Label>
        <Input
          id="settings-email"
          type="email"
          autoComplete="email"
          placeholder={identity.account.email}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="settings-email-pass">{t('Current password')}</Label>
        <Input
          id="settings-email-pass"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t('The email is your key to the account — changing it asks for your password once.')}
        </p>
      </div>
      <div className="flex gap-2">
        <Button disabled={busy || !email.trim() || !password} onClick={save}>
          {t('Change email')}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
          {t('Cancel')}
        </Button>
      </div>
    </div>
  )
}

function PasswordRow() {
  const [editing, setEditing] = useState(false)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (next !== confirm) {
      toast.error(t('The new passwords do not match'))
      return
    }
    setBusy(true)
    try {
      await changePassword(current, next)
      toast.success(t('Password changed'))
      setEditing(false)
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not change the password'))
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <div>
          <div className="text-sm font-medium">{t('Password')}</div>
          <div className="text-xs text-muted-foreground">••••••••</div>
        </div>
        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
          {t('Change')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3 border-t pt-4">
      <div className="space-y-2">
        <Label htmlFor="settings-pass-current">{t('Current password')}</Label>
        <Input
          id="settings-pass-current"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="settings-pass-new">{t('New password')}</Label>
          <Input
            id="settings-pass-new"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="settings-pass-confirm">{t('Again, to be sure')}</Label>
          <Input
            id="settings-pass-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button disabled={busy || !current || next.length < 8 || !confirm} onClick={save}>
          {t('Change password')}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
          {t('Cancel')}
        </Button>
      </div>
      {next && next.length < 8 ? (
        <p className="text-xs text-muted-foreground">{t('At least 8 characters.')}</p>
      ) : null}
    </div>
  )
}

// ── Language ────────────────────────────────────────────────────────────────

/**
 * The whole app in one language or the other — chosen here, remembered on
 * this device.
 *
 * Both names are written in their own language, never translated ("Tiếng
 * Việt" does not become "Vietnamese"): a reader who has landed in the wrong
 * language has to be able to find their way out of it, and the one word they
 * are certain to recognise is the name of their own.
 */
function LanguageRow() {
  const { locale, setLocale, locales } = useLocale()

  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <div className="text-sm font-medium">{t('Language')}</div>
        <div className="text-xs text-muted-foreground">
          {t('The whole app — menus, labels, dates — in this language.')}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        {locales.map((option) => (
          <Button
            key={option}
            size="sm"
            variant={option === locale ? 'default' : 'outline'}
            aria-pressed={option === locale}
            lang={LOCALE_TAGS[option]}
            onClick={() => setLocale(option)}
          >
            {LOCALE_NAMES[option]}
          </Button>
        ))}
      </div>
    </div>
  )
}

// ── the page ────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const router = useRouter()

  // Same act as the avatar menu's Sign out — one helper, so the two can
  // never drift apart again (and the auth context hears the event).
  const signOutDevice = () => {
    signOutEverywhere()
    router.push('/login')
  }

  return (
    <AccountPage
      title={t('Settings')}
      subtitle={t('How the app works for you — language, sign-in, this device.')}
    >
      {(identity, setIdentity) => (
        <>
          <Section icon={<Languages className="h-5 w-5" />} title={t('Preferences')}>
            <LanguageRow />
          </Section>

          <Section icon={<KeyRound className="h-5 w-5" />} title={t('Sign-in')}>
            <EmailRow identity={identity} onSaved={setIdentity} />
            <PasswordRow />
            <div className="flex items-start gap-2 border-t pt-4 text-xs text-muted-foreground">
              <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                {t('Forgot your password someday? Any keeper of your family can hand you a reset link from their family page — no email server needed.')}
              </p>
            </div>
          </Section>

          <Section icon={<Smartphone className="h-5 w-5" />} title={t('This device')}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium">{t('Sign out on this device')}</div>
                <div className="text-xs text-muted-foreground">
                  {t('Leaves every family and your account, on this device only.')}
                </div>
              </div>
              <Button size="sm" variant="destructive" onClick={signOutDevice}>
                <LogOut className="mr-1.5 h-4 w-4" />
                {t('Sign out')}
              </Button>
            </div>
          </Section>
        </>
      )}
    </AccountPage>
  )
}
