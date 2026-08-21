'use client'

/**
 * The invite accept page — the doorway into a family space.
 *
 * Opened from a shared link. Shows which family is inviting, then: existing
 * VietFam account → one tap to join; no account → register right here.
 * On accept the backend provisions the (invisible) per-tree access and
 * returns a house session, which lands in the switcher like any other.
 */

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  acceptInvite,
  getInvitePreview,
  loginAccount,
  registerAccount,
  type InvitePreview,
} from '@/lib/api/social/membership'
import { getIdentity, type Identity } from '@/lib/auth/identity'
import { signOutEverywhere } from '@/lib/auth/tokens'
import { renameHouse, upsertHouseFromLogin } from '@/lib/auth/sessions'
import { t } from '@/lib/i18n'

// English keys; `t()` at the point of display (they are read once, here).
const ROLE_LABEL: Record<number, string> = {
  1: 'member',
  2: 'contributor',
  3: 'editor',
  4: 'owner',
}

export default function InviteAcceptPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const inviteId = params?.id

  const [invite, setInvite] = useState<InvitePreview | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [identity, setIdentity] = useState<Identity | null>(null)
  const [mode, setMode] = useState<'register' | 'login'>('register')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  // A targeted invite proposes "you are {person}" — this is the joiner
  // saying the link reached the wrong hands, politely.
  const [notMe, setNotMe] = useState(false)

  useEffect(() => {
    setIdentity(getIdentity())
    if (!inviteId) return
    getInvitePreview(inviteId)
      .then((preview) => {
        setInvite(preview)
        // Recognition, not registration: a targeted invite already knows
        // who you are — start the name field from it.
        if (preview.personLabel) {
          setName((current) => current || preview.personLabel!)
        }
      })
      .catch((error: Error) => setLoadError(error.message))
  }, [inviteId])

  const join = async () => {
    if (!inviteId) return
    setBusy(true)
    try {
      const grant = await acceptInvite(inviteId, !notMe)
      const house = upsertHouseFromLogin(
        grant.accessToken,
        grant.refreshToken ?? null,
        grant.serverUrl
      )
      renameHouse(house.id, grant.familyLabel)
      toast.success(t('Welcome to {family}', { family: grant.familyLabel }))
      // Land on the family's own page, not the merged Home: this is the one
      // moment they're motivated to answer "who am I here?", and the page
      // leads with it — recognition for a targeted invite, "find yourself"
      // otherwise. Founders already land here.
      router.push(`/family/${house.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not join'))
      setBusy(false)
    }
  }

  const authenticateThenJoin = async () => {
    setBusy(true)
    try {
      if (mode === 'register') {
        await registerAccount(email.trim(), password, name.trim())
      } else {
        await loginAccount(email.trim(), password)
      }
      setIdentity(getIdentity())
      await join()
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (mode === 'register' && /exists/i.test(message)) {
        // They already have an account — flip to sign-in with the email kept.
        setMode('login')
        toast.info(t('This email already has an account — sign in below.'))
      } else {
        toast.error(message || t('Sign-in failed'))
      }
      setBusy(false)
    }
  }

  if (loadError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-center text-2xl">{t('This invite has closed')}</CardTitle>
          <CardDescription className="text-center">{loadError}</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (!invite) {
    return (
      <Card>
        <CardHeader>
          <CardDescription className="text-center">{t('Reading the invitation…')}</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-center text-2xl">
          {invite.personLabel && !notMe
            ? t('{family} knows you as {person}', {
                family: invite.familyLabel,
                person: invite.personLabel,
              })
            : t('{family} invites you', { family: invite.familyLabel })}
        </CardTitle>
        <CardDescription className="text-center">
          {invite.personLabel && !notMe
            ? t(
                "Joining recognizes you as {person} in the family tree — your page, your place. You'll join as {role}.",
                { person: invite.personLabel, role: t(ROLE_LABEL[invite.role] ?? 'member') }
              )
            : t(
                "You'll join as {role} — this family will appear beside any others in your VietFam account.",
                { role: t(ROLE_LABEL[invite.role] ?? 'member') }
              )}
        </CardDescription>
        {invite.personLabel ? (
          <button
            type="button"
            className="mx-auto block text-xs text-muted-foreground underline-offset-4 hover:underline"
            onClick={() => {
              const next = !notMe
              setNotMe(next)
              // The prefilled name belongs to the named person, not to
              // whoever actually opened the link.
              setName((current) => {
                if (next) return current === invite.personLabel ? '' : current
                return current || invite.personLabel!
              })
            }}
          >
            {notMe
              ? t('Actually, I am {person}', { person: invite.personLabel })
              : t("I'm not {person}", { person: invite.personLabel })}
          </button>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {identity ? (
          <div className="space-y-3">
            <p className="text-center text-sm text-muted-foreground">
              {t('Signed in as')} <strong>{identity.account.displayName}</strong> (
              {identity.account.email})
            </p>
            <Button className="w-full" disabled={busy} onClick={join}>
              {busy ? t('Joining…') : t('Join {family}', { family: invite.familyLabel })}
            </Button>
            <button
              type="button"
              className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
              onClick={() => {
                // Family sessions belong to the account being dropped —
                // clear them too, or the invitee joins on top of someone
                // else's open houses.
                signOutEverywhere()
                setIdentity(null)
              }}
            >
              {t('Not you? Use a different account')}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-center gap-4 text-sm">
              <button
                type="button"
                className={mode === 'register' ? 'font-semibold underline' : 'text-muted-foreground'}
                onClick={() => setMode('register')}
              >
                {t("I'm new")}
              </button>
              <button
                type="button"
                className={mode === 'login' ? 'font-semibold underline' : 'text-muted-foreground'}
                onClick={() => setMode('login')}
              >
                {t('I have an account')}
              </button>
            </div>
            {mode === 'register' && (
              <div className="space-y-2">
                <Label htmlFor="invite-name">{t('Your name')}</Label>
                <Input
                  id="invite-name"
                  placeholder={t('How the family knows you')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="invite-email">{t('Email')}</Label>
              <Input
                id="invite-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invite-password">{t('Password')}</Label>
              <Input
                id="invite-password"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {mode === 'register' && password.length > 0 && password.length < 8 ? (
                <p className="text-xs text-muted-foreground">{t('At least 8 characters.')}</p>
              ) : null}
            </div>
            <Button
              className="w-full"
              disabled={
                busy ||
                !email ||
                !password ||
                (mode === 'register' && (!name || password.length < 8))
              }
              onClick={authenticateThenJoin}
            >
              {busy
                ? t('One moment…')
                : mode === 'register'
                  ? t('Create account & join')
                  : t('Sign in & join')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
