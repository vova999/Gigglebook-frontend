'use client'

/**
 * Profile — who you are, to every family you belong to.
 *
 * Identity here is per family (in your father's house you are "Anh Hùng",
 * in your in-laws' "Con rể"), but it is edited once: name and photo fan out
 * across every membership, and the roster below says where you belong and
 * whether each family's tree knows which person you are. The per-family
 * acts — find yourself, invite, rename, leave — live on each family's page;
 * the roster points there.
 *
 * Settings (/settings) is the other account page: how the app works for
 * you — language, sign-in, this device. Nothing about who you are.
 */

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ChevronRight, Plus, UserRound, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AccountPage, Section } from '@/components/account/shell'
import { myMemberships, updateAccount } from '@/lib/api/social/membership'
import { getMyProfileIn } from '@/lib/api/social/identity-claims'
import { uploadHousePhoto } from '@/lib/api/social/house-feed'
import { useMySocialProfile } from '@/hooks/use-social'
import { GradientAvatar } from '@/components/home/primitives'
import type { Identity } from '@/lib/auth/identity'
import { getActiveHouse, listHouses, type HouseSession } from '@/lib/auth/sessions'
import { t } from '@/lib/i18n'

// English keys, translated where they are shown.
const ROLE_LABEL: Record<number, string> = {
  1: 'member',
  2: 'contributor',
  3: 'editor',
  4: 'keeper',
}

// ── You: photo · name ───────────────────────────────────────────────────────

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
      toast.error(t('That file is not an image'))
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error(t('Photos can be at most 10 MB'))
      return
    }
    setBusy(true)
    try {
      // /v1/media needs a house token; this wrapper handles the refresh.
      const uploaded = await uploadHousePhoto(house, file)
      await save(uploaded.url)
      toast.success(t('Your photo is set — in every family'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not save the photo'))
    } finally {
      setBusy(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await save('')
      toast.success(t('Photo removed'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not remove the photo'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <GradientAvatar size={48} mine name={profile?.displayName} src={profile?.avatarUrl} />
        <div>
          <div className="text-sm font-medium">{t('Your photo')}</div>
          <div className="text-xs text-muted-foreground">
            {house
              ? t('Shown on everything you write, in every family')
              : t('Join or open a family first — photos are stored with your families')}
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
            {t('Remove')}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !house}
          onClick={() => fileInput.current?.click()}
        >
          {busy ? t('Saving…') : profile?.avatarUrl ? t('Change') : t('Add photo')}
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
      toast.success(t('Your name is updated — on your old posts too'))
      onSaved(fresh)
      setEditing(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not change your name'))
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
            {t('Your name — how your family sees you on every post')}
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
          {t('Edit')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="settings-name">{t('Your name')}</Label>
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
          {t('Save')}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
          {t('Cancel')}
        </Button>
      </div>
    </div>
  )
}

// ── Your families: where you belong, and who you are in each ────────────────

/**
 * One row per membership — role, and whether that family's tree knows which
 * person you are. A signpost, not a control panel: the acts themselves
 * (find yourself, invite, rename, leave) live on the family's page.
 */
function FamiliesRoster() {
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
    return <p className="text-sm text-muted-foreground">{t('Finding your families…')}</p>
  }
  if ((memberships.data?.length ?? 0) === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('No families yet —')}{' '}
        <Link className="underline underline-offset-4" href="/login">
          {t('open an invite or found one')}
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
                {t(ROLE_LABEL[m.role] ?? 'member')}
                {' · '}
                {linked ? t('you are on the family tree') : t('not yet linked to the tree')}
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
      {/* The account home: restore a family, paste an invite, or found one. */}
      <Link
        href="/login"
        className="flex items-center gap-2 rounded-lg border border-dashed p-3 text-sm text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
      >
        <Plus className="h-4 w-4 shrink-0" />
        {t('Add a family…')}
      </Link>
      <p className="text-xs text-muted-foreground">
        {t("Inviting, renaming, and who-is-who live on each family's page.")}
      </p>
    </div>
  )
}

// ── the page ────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  return (
    <AccountPage title={t('Profile')} subtitle={t('Who you are — to every family you belong to.')}>
      {(identity, setIdentity) => (
        <>
          <Section icon={<UserRound className="h-5 w-5" />} title={t('You')}>
            <AvatarRow />
            <NameRow identity={identity} onSaved={setIdentity} />
          </Section>

          <Section
            icon={<Users className="h-5 w-5" />}
            title={t('Your families')}
            description={t('Where you belong, and who you are in each.')}
          >
            <FamiliesRoster />
          </Section>
        </>
      )}
    </AccountPage>
  )
}
