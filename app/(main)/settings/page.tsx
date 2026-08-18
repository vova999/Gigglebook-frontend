'use client'

/**
 * Settings — the ACCOUNT's page, and only the account's.
 *
 * Three kinds of settings live in three homes: the account (name, email,
 * password, security) lives HERE; each family's controls (invites, rename,
 * members, your "this is me" link) live on that family's page; view options
 * (tree display) live inside the feature where their effect is visible.
 * The families section below is a signpost to the second home, not a copy
 * of it.
 */

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ChevronRight, KeyRound, Languages, LogOut, Mail, UserRound, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  changePassword,
  isMembershipAvailable,
  myMemberships,
  updateAccount,
} from '@/lib/api/social/membership'
import { getMyProfileIn } from '@/lib/api/social/identity-claims'
import { uploadHousePhoto } from '@/lib/api/social/house-feed'
import { useMySocialProfile } from '@/hooks/use-social'
import { GradientAvatar } from '@/components/home/primitives'
import { getIdentity, type Identity } from '@/lib/auth/identity'
import { signOutEverywhere } from '@/lib/auth/tokens'
import { getActiveHouse, listHouses, type HouseSession } from '@/lib/auth/sessions'

const ROLE_LABEL: Record<number, string> = {
  1: 'member',
  2: 'contributor',
  3: 'editor',
  4: 'keeper',
}

// ── section shell ───────────────────────────────────────────────────────────

function Section({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          {icon}
          {title}
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  )
}

// ── You: photo · name · email · password ────────────────────────────────────

const MAX_PHOTO_BYTES = 10 * 1024 * 1024

/**
 * Your face. Stored per family (one profile row each) but edited once here,
 * the same way the name is — people expect one photo of themselves, and the
 * backend fans it out across every membership.
 */
function AvatarRow() {
  const queryClient = useQueryClient()
  const { data: profile } = useMySocialProfile()
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const house = typeof window !== 'undefined' ? getActiveHouse() : null

  const save = async (avatarUrl: string) => {
    await updateAccount({ avatarUrl })
    await queryClient.invalidateQueries({ queryKey: ['social', 'me'] })
  }

  const pick = async (file: File | undefined) => {
    if (!file || !house) return
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image')
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error('Photos can be at most 10 MB')
      return
    }
    setBusy(true)
    try {
      // /v1/media needs a house token; this wrapper handles the refresh.
      const uploaded = await uploadHousePhoto(house, file)
      await save(uploaded.url)
      toast.success('Your photo is set — in every family')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the photo')
    } finally {
      setBusy(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await save('')
      toast.success('Photo removed')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove the photo')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <GradientAvatar size={48} mine name={profile?.displayName} src={profile?.avatarUrl} />
        <div>
          <div className="text-sm font-medium">Your photo</div>
          <div className="text-xs text-muted-foreground">
            {house
              ? 'Shown on everything you write, in every family'
              : 'Join or open a family first — photos are stored with your families'}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
        {profile?.avatarUrl ? (
          <Button size="sm" variant="ghost" disabled={busy} onClick={remove}>
            Remove
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !house}
          onClick={() => fileInput.current?.click()}
        >
          {busy ? 'Saving…' : profile?.avatarUrl ? 'Change' : 'Add photo'}
        </Button>
      </div>
    </div>
  )
}

function NameRow({ identity, onSaved }: { identity: Identity; onSaved: (i: Identity) => void }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(identity.account.displayName)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      const fresh = await updateAccount({ displayName: name.trim() })
      toast.success('Your name is updated — on your old posts too')
      onSaved(fresh)
      setEditing(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not change your name')
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium">{identity.account.displayName}</div>
          <div className="text-xs text-muted-foreground">
            Your name — how your family sees you on every post
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setName(identity.account.displayName)
            setEditing(true)
          }}
        >
          Edit
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="settings-name">Your name</Label>
      <div className="flex gap-2">
        <Input
          id="settings-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && name.trim()) void save()
          }}
        />
        <Button disabled={busy || !name.trim()} onClick={save}>
          Save
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

function EmailRow({ identity, onSaved }: { identity: Identity; onSaved: (i: Identity) => void }) {
  const [editing, setEditing] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      const fresh = await updateAccount({ email: email.trim(), currentPassword: password })
      toast.success('Your email is updated — use it next time you sign in')
      onSaved(fresh)
      setEditing(false)
      setEmail('')
      setPassword('')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not change your email')
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <div>
          <div className="text-sm font-medium">{identity.account.email}</div>
          <div className="text-xs text-muted-foreground">Your email — how you sign in</div>
        </div>
        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
          Change
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3 border-t pt-4">
      <div className="space-y-2">
        <Label htmlFor="settings-email">New email</Label>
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
        <Label htmlFor="settings-email-pass">Current password</Label>
        <Input
          id="settings-email-pass"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          The email is your key to the account — changing it asks for your password once.
        </p>
      </div>
      <div className="flex gap-2">
        <Button disabled={busy || !email.trim() || !password} onClick={save}>
          Change email
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
          Cancel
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
      toast.error('The new passwords do not match')
      return
    }
    setBusy(true)
    try {
      await changePassword(current, next)
      toast.success('Password changed')
      setEditing(false)
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not change the password')
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <div>
          <div className="text-sm font-medium">Password</div>
          <div className="text-xs text-muted-foreground">••••••••</div>
        </div>
        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
          Change
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3 border-t pt-4">
      <div className="space-y-2">
        <Label htmlFor="settings-pass-current">Current password</Label>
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
          <Label htmlFor="settings-pass-new">New password</Label>
          <Input
            id="settings-pass-new"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="settings-pass-confirm">Again, to be sure</Label>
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
          Change password
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
      {next && next.length < 8 ? (
        <p className="text-xs text-muted-foreground">At least 8 characters.</p>
      ) : null}
    </div>
  )
}

// ── Your families: a signpost, not a control panel ──────────────────────────

function FamiliesSection() {
  const memberships = useQuery({ queryKey: ['memberships'], queryFn: myMemberships })
  const [houses, setHouses] = useState<HouseSession[]>([])
  useEffect(() => setHouses(listHouses()), [])

  const houseByTree = new Map(houses.map((h) => [h.treeId, h]))
  const identities = useQuery({
    queryKey: ['settings-identities', houses.map((h) => h.id).join(',')],
    queryFn: async () => {
      const entries = await Promise.all(
        houses.map(async (h) => [h.treeId, await getMyProfileIn(h)] as const)
      )
      return new Map(entries)
    },
    enabled: houses.length > 0,
    staleTime: 5 * 60 * 1000,
  })

  if (memberships.isLoading) {
    return <p className="text-sm text-muted-foreground">Finding your families…</p>
  }
  if ((memberships.data?.length ?? 0) === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No families yet —{' '}
        <Link className="underline underline-offset-4" href="/login">
          open an invite or found one
        </Link>
        .
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {memberships.data!.map((m) => {
        const house = houseByTree.get(m.treeId)
        const profile = identities.data?.get(m.treeId)
        const linked = Boolean(profile?.personHandle)
        const row = (
          <div className="flex w-full items-center justify-between gap-3">
            <div className="min-w-0 text-left">
              <div className="truncate text-sm font-medium">{m.familyLabel}</div>
              <div className="text-xs text-muted-foreground">
                {ROLE_LABEL[m.role] ?? 'member'}
                {' · '}
                {linked ? 'you are on the family tree' : 'not yet linked to the tree'}
              </div>
            </div>
            {house ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /> : null}
          </div>
        )
        return house ? (
          <Link
            key={m.id}
            href={`/family/${house.id}`}
            className="block rounded-lg border p-3 transition-colors hover:bg-muted/50"
          >
            {row}
          </Link>
        ) : (
          <div key={m.id} className="rounded-lg border p-3">
            {row}
          </div>
        )
      })}
      <p className="text-xs text-muted-foreground">
        Inviting, renaming, and who-is-who live on each family&apos;s page.
      </p>
    </div>
  )
}

// ── the page ────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const router = useRouter()
  const [identity, setIdentity] = useState<Identity | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setIdentity(getIdentity())
    setHydrated(true)
  }, [])

  // Same act as the avatar menu's Sign out — one helper, so the two can
  // never drift apart again (and the auth context hears the event).
  const signOutDevice = () => {
    signOutEverywhere()
    router.push('/login')
  }

  if (!hydrated) return null

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Your account — the one behind all your families.</p>
      </div>

      {!isMembershipAvailable() ? (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            Design mode — no account service configured, so there is nothing to edit here.
          </CardContent>
        </Card>
      ) : !identity ? (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            This device is signed into a family directly, without a VietFam account.{' '}
            <Link className="underline underline-offset-4" href="/login">
              Go to the sign-in page
            </Link>{' '}
            to create one — it keeps all your families under one email.
          </CardContent>
        </Card>
      ) : (
        <>
          <Section icon={<UserRound className="h-5 w-5" />} title="You">
            <AvatarRow />
            <NameRow identity={identity} onSaved={setIdentity} />
            <EmailRow identity={identity} onSaved={setIdentity} />
            <PasswordRow />
          </Section>

          <Section
            icon={<Users className="h-5 w-5" />}
            title="Your families"
            description="Where you belong, and who you are in each."
          >
            <FamiliesSection />
          </Section>

          <Section icon={<Languages className="h-5 w-5" />} title="Preferences">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium">Language · Ngôn ngữ</div>
                <div className="text-xs text-muted-foreground">English</div>
              </div>
              <Button size="sm" variant="outline" disabled title="Tiếng Việt is on its way">
                Tiếng Việt — sắp có
              </Button>
            </div>
          </Section>

          <Section icon={<KeyRound className="h-5 w-5" />} title="Security">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium">Sign out on this device</div>
                <div className="text-xs text-muted-foreground">
                  Leaves every family and your account, on this device only.
                </div>
              </div>
              <Button size="sm" variant="destructive" onClick={signOutDevice}>
                <LogOut className="mr-1.5 h-4 w-4" />
                Sign out
              </Button>
            </div>
            <div className="flex items-start gap-2 border-t pt-4 text-xs text-muted-foreground">
              <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                Forgot your password someday? Any keeper of your family can hand you a reset
                link from their family page — no email server needed.
              </p>
            </div>
          </Section>
        </>
      )}
    </div>
  )
}
