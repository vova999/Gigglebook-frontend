'use client'

/**
 * The account home — the ONE door into VietFam.
 *
 * Email is the only credential a person ever holds; Gramps users are
 * internal plumbing (shadow accounts, docs/MEMBERSHIP_DESIGN.md). Signed
 * out: sign in / create an account. Signed in: your families (one tap
 * restores any of them on any device), paste an invite link, or found a
 * brand-new family. A raw Gramps login form survives only as the design-
 * mode fallback when no social backend is configured.
 */

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import {
  foundFamily,
  isMembershipAvailable,
  linkCurrentHouse,
  loginAccount,
  membershipSession,
  myMemberships,
  registerAccount,
  type MembershipInfo,
} from '@/lib/api/social/membership'
import { getIdentity, type Identity } from '@/lib/auth/identity'
import { signOutEverywhere } from '@/lib/auth/tokens'
import { openAllFamilies } from '@/lib/auth/open-families'
import {
  getActiveHouse,
  listHouses,
  renameHouse,
  upsertHouseFromLogin,
  type HouseSession,
} from '@/lib/auth/sessions'
import { t } from '@/lib/i18n'

const ROLE_LABEL: Record<number, string> = {
  1: 'member',
  2: 'contributor',
  3: 'editor',
  4: 'keeper',
}

/** Pull an invite id out of a pasted link (or accept a bare uuid). */
function parseInviteId(text: string): string | null {
  const match = text.trim().match(/invite\/([0-9a-f-]{36})/i) ?? text.trim().match(/^([0-9a-f-]{36})$/i)
  return match?.[1] ?? null
}

function Logomark() {
  return (
    <div className="mb-2 flex justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/vietfam/logomark.svg" alt="" width={56} height={56} />
    </div>
  )
}

// ── signed-out: sign in / create account ────────────────────────────────────

function AuthCard({ onSignedIn }: { onSignedIn: (identity: Identity) => Promise<void> }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      const identity =
        mode === 'register'
          ? await registerAccount(email.trim(), password, name.trim())
          : await loginAccount(email.trim(), password)
      // Awaited so the busy state covers opening the families too — the next
      // thing the user sees is Home, not a flash of the account page.
      await onSignedIn(identity)
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (mode === 'register' && /exists/i.test(message)) {
        // A returning person on the "I'm new" tab: don't leave them with a
        // dead 409 — flip to sign-in with the email kept.
        setMode('login')
        toast.info(t('This email already has an account — sign in below.'))
      } else {
        toast.error(message || t('Sign-in failed'))
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-1">
        <Logomark />
        <CardTitle className="text-center text-2xl">
          {mode === 'login' ? t('Welcome to VietFam') : t('Create your account')}
        </CardTitle>
        <CardDescription className="text-center">
          {t('One account for all your families — sign in with your email.')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-center gap-4 text-sm">
          <button
            type="button"
            className={mode === 'login' ? 'font-semibold underline' : 'text-muted-foreground'}
            onClick={() => setMode('login')}
          >
            {t('Sign in')}
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'font-semibold underline' : 'text-muted-foreground'}
            onClick={() => setMode('register')}
          >
            {t("I'm new")}
          </button>
        </div>

        {mode === 'register' && (
          <div className="space-y-2">
            <Label htmlFor="acct-name">{t('Your name')}</Label>
            <Input
              id="acct-name"
              placeholder={t('How your family knows you')}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="acct-email">{t('Email')}</Label>
          <Input
            id="acct-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="acct-password">{t('Password')}</Label>
          <Input
            id="acct-password"
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void submit()
            }}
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
          onClick={submit}
        >
          {busy ? t('One moment…') : mode === 'register' ? t('Create account') : t('Sign in')}
        </Button>
        {mode === 'login' ? (
          <p className="text-center text-xs text-muted-foreground">
            {t("Forgot your password? Ask your family's keeper for a reset link.")}
          </p>
        ) : (
          <p className="text-center text-xs text-muted-foreground">
            {t('Have an invite link? Open it — it signs you up and in, in one step.')}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

// ── signed-in: the account home ─────────────────────────────────────────────

function FamilyRow({
  membership,
  onOpen,
  busy,
}: {
  membership: MembershipInfo
  onOpen: (membership: MembershipInfo) => void
  busy: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium">{membership.familyLabel}</div>
        <div className="text-xs text-muted-foreground">
          {t(ROLE_LABEL[membership.role] ?? 'member')}
        </div>
      </div>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => onOpen(membership)}>
        {t('Open')}
      </Button>
    </div>
  )
}

function AccountHome({ identity, onSwitchAccount }: { identity: Identity; onSwitchAccount: () => void }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [inviteText, setInviteText] = useState('')
  const [newFamilyName, setNewFamilyName] = useState('')
  const [founding, setFounding] = useState(false)

  const memberships = useQuery({ queryKey: ['memberships'], queryFn: myMemberships })
  const localHouses = useMemo(() => listHouses(), [])
  const activeHouse = getActiveHouse()

  // Every family should already be open the moment you're signed in — mint
  // any session this device is missing, quietly (new device, family joined
  // elsewhere). The list below is management, not a gate.
  useEffect(() => {
    if ((memberships.data?.length ?? 0) === 0) return
    void openAllFamilies()
  }, [memberships.data])

  // Migration affordance: a local (raw-Gramps) session not yet in the account.
  const unlinkedActive: HouseSession | null =
    activeHouse && !memberships.data?.some((m) => m.treeId === activeHouse.treeId)
      ? activeHouse
      : null

  const enter = (grant: { accessToken: string; refreshToken?: string | null; serverUrl: string; familyLabel: string }) => {
    const house = upsertHouseFromLogin(grant.accessToken, grant.refreshToken ?? null, grant.serverUrl)
    renameHouse(house.id, grant.familyLabel)
    return house
  }

  const open = useMutation({
    mutationFn: (membership: MembershipInfo) => membershipSession(membership.id),
    // Home already merges every family — entering ONE family means its page.
    onSuccess: (grant) => router.push(`/family/${enter(grant).id}`),
    onError: (error: Error) => toast.error(error.message || t('Could not open this family')),
  })

  const found = async () => {
    const name = newFamilyName.trim()
    if (!name) return
    setFounding(true)
    try {
      const grant = await foundFamily(name)
      toast.success(t('{family} — founded. You are its keeper.', { family: name }))
      // Land on the new family's page: its next step (invite everyone) lives there.
      router.push(`/family/${enter(grant).id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not found the family'))
      // The family may exist even when opening it failed (the backend
      // treats the membership as the success condition) — show it.
      await queryClient.invalidateQueries({ queryKey: ['memberships'] })
      setFounding(false)
    }
  }

  const openInvite = () => {
    const id = parseInviteId(inviteText)
    if (!id) {
      toast.error(t('That does not look like an invite link'))
      return
    }
    router.push(`/invite/${id}`)
  }

  const link = async () => {
    if (!unlinkedActive) return
    try {
      const membership = await linkCurrentHouse(unlinkedActive.label)
      await queryClient.invalidateQueries({ queryKey: ['memberships'] })
      // Open it straight away: the first open upgrades the house to an
      // account-backed session (restorable on any device) and carries the
      // identity across, so the swap is invisible.
      const grant = await membershipSession(membership.id)
      toast.success(t('{family} is now part of your account', { family: unlinkedActive.label }))
      enter(grant)
      router.push('/home')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not link this family'))
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-1">
        <Logomark />
        <CardTitle className="text-center text-2xl">
          {t('Chào')} {identity.account.displayName}
        </CardTitle>
        <CardDescription className="text-center">
          {t('Your families follow your account — on any device.')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Your families */}
        <div className="space-y-2">
          {memberships.isLoading ? (
            <p className="text-center text-sm text-muted-foreground">{t('Finding your families…')}</p>
          ) : (memberships.data?.length ?? 0) > 0 ? (
            memberships.data!.map((m) => (
              <FamilyRow key={m.id} membership={m} onOpen={(mm) => open.mutate(mm)} busy={open.isPending} />
            ))
          ) : (
            <p className="text-center text-sm text-muted-foreground">
              {t('No families yet — open an invite link, or found your own below.')}
            </p>
          )}
          {(memberships.data?.length ?? 0) > 0 || localHouses.length > 0 ? (
            <Button
              className="w-full"
              onClick={async () => {
                // Make sure every family is open before landing on the
                // merged Home (no-op when the sessions already exist).
                const { failed } = await openAllFamilies()
                if (failed.length > 0) {
                  toast.error(
                    t("Couldn't open {families} — its posts may be missing from Home", {
                      families: failed.join(', '),
                    })
                  )
                }
                router.push('/home')
              }}
            >
              {t('Go to your home →')}
            </Button>
          ) : null}
        </div>

        {unlinkedActive ? (
          <div className="rounded-lg border border-dashed p-3 text-sm">
            {t('This device is signed into')} <strong>{unlinkedActive.label}</strong> {t('outside your account.')}{' '}
            <button type="button" className="underline underline-offset-4" onClick={link}>
              {t('Link it to your account')}
            </button>
          </div>
        ) : null}

        {/* Paste an invite */}
        <div className="space-y-2">
          <Label htmlFor="invite-link">{t('Have an invite link?')}</Label>
          <div className="flex gap-2">
            <Input
              id="invite-link"
              placeholder={t('Paste it here…')}
              value={inviteText}
              onChange={(e) => setInviteText(e.target.value)}
            />
            <Button variant="outline" disabled={!inviteText.trim()} onClick={openInvite}>
              {t('Open')}
            </Button>
          </div>
        </div>

        {/* Found a family */}
        <div className="space-y-2">
          <Label htmlFor="new-family">{t('Start a new family space')}</Label>
          <div className="flex gap-2">
            <Input
              id="new-family"
              placeholder={t('Nhà Nội, Gia đình Nguyễn…')}
              value={newFamilyName}
              onChange={(e) => setNewFamilyName(e.target.value)}
            />
            <Button disabled={founding || !newFamilyName.trim()} onClick={found}>
              {founding ? t('Founding…') : t('Found')}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {t('A brand-new tree with you as its keeper — invite everyone after.')}
          </p>
        </div>

        <button
          type="button"
          className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
          onClick={onSwitchAccount}
        >
          {t('Not {name}? Use a different account', { name: identity.account.displayName })}
        </button>
      </CardContent>
    </Card>
  )
}

// ── design-mode fallback (no social backend configured) ─────────────────────

function GrampsFallbackLogin() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      await login(username, password)
      toast.success(t('Login successful!'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Login failed'))
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-1">
        <Logomark />
        <CardTitle className="text-center text-2xl">{t('Welcome back')}</CardTitle>
        <CardDescription className="text-center">
          {t('Design mode — direct Gramps sign-in (no account service configured).')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="username">{t('Username')}</Label>
          <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">{t('Password')}</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void submit()
            }}
          />
        </div>
        <Button className="w-full" disabled={busy || !username || !password} onClick={submit}>
          {busy ? t('Signing in…') : t('Sign in')}
        </Button>
      </CardContent>
    </Card>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const [identity, setIdentity] = useState<Identity | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setIdentity(getIdentity())
    setHydrated(true)
  }, [])

  // Signing in opens EVERY family at once and lands on the merged Home —
  // no pick-a-family stop. The account page only appears when there is
  // nothing to open yet (no families: invite / found affordances).
  const signedIn = async (fresh: Identity) => {
    const { failed } = await openAllFamilies()
    if (failed.length > 0) {
      toast.error(
        t("Couldn't open {families} — try again from your families list", {
          families: failed.join(', '),
        })
      )
    }
    if (listHouses().length > 0) {
      router.push('/home')
      return
    }
    setIdentity(fresh)
  }

  if (!isMembershipAvailable()) return <GrampsFallbackLogin />
  if (!hydrated) return null

  return identity ? (
    <AccountHome
      identity={identity}
      onSwitchAccount={() => {
        // Drop the family sessions too: they hold the *previous* account's
        // Gramps tokens, and leaving them behind would show the next person
        // that account's families in the switcher.
        signOutEverywhere()
        setIdentity(null)
      }}
    />
  ) : (
    <AuthCard onSignedIn={signedIn} />
  )
}
