'use client'

/**
 * Compose a Memory. One type — no photo/story/recipe picker. The thing that
 * matters is "who is this about?": tagging anchors the memory to people in
 * the gia phả, so it lands on their Memory Walls. An untagged memory is
 * allowed but gently nudged, because it deposits nowhere.
 *
 * A memory is KEPT IN ONE FAMILY. With several families signed in, the
 * composer asks which one (defaulting to the active house); the photo, the
 * post, and the taggable people all follow that choice — a memory for Nhà
 * Ngoại uploads with Nhà Ngoại's token and tags Nhà Ngoại's people.
 *
 * Within a family it may be FOR ONE CHI — a branch of the house — and then
 * only that chi reads it. The same picker offers the chi you belong to
 * under each family; lib/home/compose-audience.ts decides the default.
 * Tagging never widens the audience: a tagged person standing outside the
 * chi is named out loud, not quietly let in.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useHousePost, useHouseTaggablePeople } from '@/hooks/use-merged-feed'
import { useHouses } from '@/hooks/use-houses'
import { useBranch, useMyAudiences } from '@/hooks/use-branches'
import {
  audienceKey,
  defaultAudience,
  parseAudienceKey,
  readLastAudience,
  taggedOutside,
  writeLastAudience,
  type AudienceOption,
  type AudienceRef,
} from '@/lib/home/compose-audience'
import { uploadHousePhoto } from '@/lib/api/social/house-feed'
import { getActiveHouse, getHouse } from '@/lib/auth/sessions'
import type { TaggablePerson } from '@/hooks/use-home-data'
import type { PostCreateInput } from '@/types/social'
import { PersonTagPicker } from './person-tag-picker'
import { t } from '@/lib/i18n'

const MAX_PHOTO_BYTES = 10 * 1024 * 1024

const composeSchema = z
  .object({
    title: z.string().max(160).optional(),
    body: z.string().max(8000).optional(),
  })
  .refine((data) => Boolean(data.title?.trim() || data.body?.trim()), {
    message: 'Write a little something first.', // translated where it is shown
    path: ['body'],
  })

type ComposeValues = z.infer<typeof composeSchema>

/**
 * "Nhà Nội — everyone" / "Nhà Nội › Chi ông Ba · 27 people". The family is
 * named only when there is more than one to tell apart.
 */
function audienceLabel(option: AudienceOption, multiHouse: boolean): string {
  if (option.branchId === null) {
    return multiHouse
      ? t('{family} — everyone', { family: option.houseLabel })
      : t('Everyone in the family')
  }
  const chi = multiHouse
    ? `${option.houseLabel} › ${option.branchName ?? ''}`
    : (option.branchName ?? '')
  return option.count === null ? chi : `${chi} · ${t('{n} people', { n: option.count })}`
}

export function ComposeDialog({
  open,
  onOpenChange,
  about,
  targetHouseId,
  targetBranchId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pre-tag the memory (e.g. composing from a person's wall). */
  about?: TaggablePerson
  /** Lock the memory to one family (the family page). */
  targetHouseId?: string
  /** Lock the memory to one chi of that family (the chi's page). */
  targetBranchId?: string
}) {
  const createPost = useHousePost()
  const { houses, activeId } = useHouses()
  const [tagged, setTagged] = useState<TaggablePerson[]>([])
  const [picked, setPicked] = useState<AudienceRef | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // A pre-tagged person belongs to the ACTIVE house's tree — lock to it.
  const lockedHouseId = targetHouseId ?? (about ? (activeId ?? undefined) : undefined)
  const { options: audiences } = useMyAudiences()
  // On offer: every family and chi you can write to — or, when the page
  // already stands in one family, that family and its chi only.
  const offered = useMemo(
    () => (lockedHouseId ? audiences.filter((o) => o.houseId === lockedHouseId) : audiences),
    [audiences, lockedHouseId]
  )
  const audience = useMemo<AudienceRef | null>(
    () =>
      picked ??
      defaultAudience(offered, {
        targetHouseId: lockedHouseId,
        targetBranchId: targetHouseId ? targetBranchId : undefined,
        activeId,
        lastUsed: readLastAudience(),
      }) ??
      (activeId ? { houseId: activeId, branchId: null } : null),
    [picked, offered, lockedHouseId, targetHouseId, targetBranchId, activeId]
  )
  const effectiveTarget = audience?.houseId ?? activeId ?? undefined
  const showAudiencePicker = !targetBranchId && offered.length > 1
  // The chi's seats — to say so when a tagged person stands outside them.
  const { data: chiDetail } = useBranch(audience?.houseId, audience?.branchId)
  const targetLabel = useMemo(() => {
    const house = houses.find((h) => h.id === effectiveTarget)
    if (!house) return null
    const chi = audience?.branchId
      ? (offered.find((o) => o.branchId === audience.branchId)?.branchName ??
        chiDetail?.name ??
        null)
      : null
    return chi ? `${house.label} › ${chi}` : house.label
  }, [houses, offered, effectiveTarget, audience?.branchId, chiDetail?.name])
  const outside = audience?.branchId ? taggedOutside(tagged, chiDetail?.people) : []
  const { people: taggablePeople } = useHouseTaggablePeople(effectiveTarget)

  const form = useForm<ComposeValues>({
    resolver: zodResolver(composeSchema),
    defaultValues: { title: '', body: '' },
  })

  const clearPhoto = () => {
    setPhotoFile(null)
    setPhotoPreview((old) => {
      if (old) URL.revokeObjectURL(old)
      return null
    })
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  useEffect(() => {
    if (open) {
      form.reset({ title: '', body: '' })
      setTagged(about ? [about] : [])
      setPicked(null)
      clearPhoto()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, about?.handle])

  // Person handles live inside one tree — switching family drops the tags;
  // moving between a family and one of its chi keeps them.
  const onPickAudience = (key: string) => {
    const next = parseAudienceKey(key)
    if (next.houseId !== audience?.houseId) setTagged([])
    setPicked(next)
  }

  const onPickPhoto = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error(t('That file is not an image'))
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error(t('Photos can be at most 10 MB'))
      return
    }
    setPhotoFile(file)
    setPhotoPreview((old) => {
      if (old) URL.revokeObjectURL(old)
      return URL.createObjectURL(file)
    })
  }

  const onSubmit = async (values: ComposeValues) => {
    const house = (effectiveTarget ? getHouse(effectiveTarget) : null) ?? getActiveHouse()
    if (!house) {
      toast.error(t('No family to keep this in — sign in first'))
      return
    }
    let photoSrc: string | undefined
    if (photoFile) {
      setUploading(true)
      try {
        photoSrc = (await uploadHousePhoto(house, photoFile)).url
      } catch (error) {
        toast.error(error instanceof Error ? error.message : t('Photo upload failed'))
        setUploading(false)
        return
      }
      setUploading(false)
    }
    const input: PostCreateInput = {
      kind: 'memory',
      title: values.title?.trim() || undefined,
      body: values.body?.trim() || undefined,
      photoSrc,
      photoTone: photoSrc ? 'warm' : undefined,
      personHandles: tagged.map((p) => p.handle),
      branchId: audience?.branchId ?? undefined,
    }
    createPost.mutate(
      { houseId: house.id, input },
      {
        onSuccess: () => {
          // Only a choice is worth remembering — a locked page taught nothing.
          if (showAudiencePicker && audience) writeLastAudience(audience)
          onOpenChange(false)
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="vietfam sm:max-w-[480px]" style={{ background: 'var(--paper-0)' }}>
        <DialogHeader>
          <DialogTitle
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontWeight: 500,
              fontSize: 24,
              letterSpacing: '-0.01em',
              color: 'var(--vf-fg-1)',
            }}
          >
            {t('What do you remember?')}
          </DialogTitle>
          <DialogDescription
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 14,
              color: 'var(--vf-fg-3)',
            }}
          >
            {t("A small thing is enough. Tag who it's about, and it's kept on their page.")}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          {showAudiencePicker ? (
            <label
              style={{
                fontFamily: 'var(--vf-font-mono)',
                fontSize: 10,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'var(--bronze-500)',
              }}
            >
              {t('Post to')}
              <select
                value={audience ? audienceKey(audience) : ''}
                onChange={(e) => onPickAudience(e.target.value)}
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: 6,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--vf-border)',
                  background: '#fff',
                  fontFamily: 'var(--vf-font-sans)',
                  fontSize: 13,
                  letterSpacing: 'normal',
                  textTransform: 'none',
                  color: 'var(--vf-fg-1)',
                }}
              >
                {offered.map((option) => (
                  <option key={option.key} value={option.key}>
                    {audienceLabel(option, houses.length > 1)}
                  </option>
                ))}
              </select>
            </label>
          ) : targetLabel && (targetBranchId || houses.length > 1) ? (
            <div
              style={{
                fontFamily: 'var(--vf-font-mono)',
                fontSize: 10,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'var(--bronze-500)',
              }}
            >
              {t('Kept in ·')} {targetLabel}
            </div>
          ) : null}

          <Input placeholder={t('A title, if it wants one')} {...form.register('title')} />
          <Textarea
            rows={5}
            placeholder={t('The memory, in your words…')}
            {...form.register('body')}
          />
          {form.formState.errors.body ? (
            <div style={{ fontSize: 12, color: 'var(--lacquer-600)' }}>
              {t(form.formState.errors.body.message ?? '')}
            </div>
          ) : null}

          <PersonTagPicker selected={tagged} onChange={setTagged} people={taggablePeople} />
          {outside.length > 0 ? (
            <div
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 12.5,
                color: 'var(--lacquer-600)',
              }}
            >
              {t("{names} won't see this — not in {chi}.", {
                names: outside.map((p) => p.name).join(', '),
                chi: chiDetail?.name ?? '',
              })}
            </div>
          ) : null}
          {tagged.length === 0 ? (
            <div
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 12.5,
                color: 'var(--vf-fg-4)',
              }}
            >
              {t("Untagged memories stay in the feed but don't reach anyone's page.")}
            </div>
          ) : null}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            style={{ display: 'none' }}
            onChange={(e) => onPickPhoto(e.target.files?.[0])}
          />
          {photoPreview ? (
            <div style={{ position: 'relative' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoPreview}
                alt={t('Photo to attach')}
                style={{
                  width: '100%',
                  maxHeight: 220,
                  objectFit: 'cover',
                  borderRadius: 8,
                  border: '1px solid var(--vf-border)',
                }}
              />
              <button
                type="button"
                onClick={clearPhoto}
                aria-label={t('Remove photo')}
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 8px',
                  fontSize: 11,
                  background: 'rgba(0,0,0,0.55)',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                {t('Remove')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="vf-btn vf-btn-ghost"
              style={{ fontSize: 13, alignSelf: 'flex-start', padding: '6px 10px' }}
              onClick={() => fileInputRef.current?.click()}
            >
              {t('+ Add a photo')}
            </button>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              className="vf-btn vf-btn-ghost"
              style={{ fontSize: 13 }}
              onClick={() => onOpenChange(false)}
            >
              {t('Not now')}
            </button>
            <button
              type="submit"
              className="vf-btn vf-btn-primary"
              style={{ fontSize: 13 }}
              disabled={createPost.isPending || uploading}
            >
              {uploading
                ? t('Sending the photo…')
                : createPost.isPending
                  ? t('Keeping…')
                  : t('Keep this memory')}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
