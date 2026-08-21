'use client'

/**
 * Managing a person's photos: attach, choose the portrait, detach.
 *
 * `media_list` is a list of references to Media rows; by Gramps convention
 * the FIRST reference is the portrait, so "set as portrait" is a reorder,
 * not a flag. Removing detaches the reference only — the photo may hang on
 * other records (the wedding picture is on both spouses). Uploading creates
 * the Media row first (see `mediaApi.uploadMedia`), then rewrites the person.
 *
 * This lives on its own rather than inside the editor's Photos card because
 * it is rendered in two places — that card, and the dialog behind the
 * portrait on the profile page. Two consequences worth keeping:
 *
 *  - Every write goes through `grampsUpdatePayload`. The profile fetches its
 *    person with `?profile=all`, and PUTting that object back verbatim is a
 *    400 ("Unknown classes: Person, profile") — verified against the live
 *    API. Stripping the server-computed keys is what makes the same code
 *    safe on both pages.
 *  - "Attach existing" reveals its picker inline instead of opening a
 *    dialog, so this component never nests one dialog inside another.
 */

import * as React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Link2, Loader2, Star, TriangleAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MediaSelector } from '@/components/forms/media-selector'
import { mediaApi } from '@/lib/api/media'
import { grampsUpdatePayload } from '@/lib/api/gramps-write'
import { portraitRect } from '@/lib/people/portrait'
import {
  withMediaRefAdded,
  withMediaRefRemoved,
  withPortrait,
} from '@/lib/people/edit-lists'
import { useUpdatePerson } from '@/hooks/use-people'
import type { Person } from '@/types/models'
import { t } from '@/lib/i18n'

export function PersonPhotos({
  person,
  refreshing,
}: {
  person: Person
  /** True while the parent refetches, so a stale record can't be written back. */
  refreshing?: boolean
}) {
  const queryClient = useQueryClient()
  const updatePerson = useUpdatePerson()
  const refs = person.media_list ?? []

  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [attaching, setAttaching] = React.useState(false)
  const [attachHandle, setAttachHandle] = React.useState<string | undefined>()
  const fileInput = React.useRef<HTMLInputElement>(null)

  const disabled = busy || updatePerson.isPending || !!refreshing

  // `next` is the fetched person with one list rewritten; the payload helper
  // drops the keys the API computes but refuses on the way in.
  const putPerson = async (next: Person) => {
    await updatePerson.mutateAsync({
      handle: person.handle,
      data: grampsUpdatePayload(next, 'Person', {}),
    })
  }

  const run = async (work: () => Promise<void>, fallback: string) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await work()
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback)
    } finally {
      setBusy(false)
    }
  }

  const upload = (file: File) =>
    run(async () => {
      const media = await mediaApi.uploadMedia(file)
      queryClient.invalidateQueries({ queryKey: ['media'] })
      await putPerson(withMediaRefAdded(person, media.handle))
    }, t('Could not upload the photo.'))

  const attach = () =>
    run(async () => {
      if (!attachHandle) return
      await putPerson(withMediaRefAdded(person, attachHandle))
      setAttaching(false)
      setAttachHandle(undefined)
    }, t('Could not attach the photo.'))

  const setPortrait = (handle: string) =>
    run(() => putPerson(withPortrait(person, handle)), t('Could not set the portrait.'))

  const detach = (handle: string) =>
    run(() => putPerson(withMediaRefRemoved(person, handle)), t('Could not remove the photo.'))

  return (
    <div className="space-y-5">
      {refs.length === 0 && (
        <p className="text-sm text-muted-foreground">{t('No photos attached yet.')}</p>
      )}

      {refs.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {refs.map((ref, index) => (
            <div key={ref.ref} className="group relative overflow-hidden rounded-md border">
              {/* eslint-disable-next-line @next/next/no-img-element -- authenticated API thumbnail */}
              <img
                // Cropped the way the portrait will be, so choosing one shows
                // the face it will actually become — several of these photos
                // are group shots framed per person.
                src={mediaApi.getMediaThumbnailUrl(ref.ref, 300, portraitRect(ref.rect))}
                alt=""
                className="aspect-square w-full object-cover"
              />
              {index === 0 && (
                <Badge className="absolute left-1.5 top-1.5" variant="secondary">
                  {t('Portrait')}
                </Badge>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/60 to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                {index !== 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-7 px-2"
                    onClick={() => setPortrait(ref.ref)}
                    disabled={disabled}
                    title={t('Set as portrait')}
                  >
                    <Star className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="h-7 px-2"
                  onClick={() => detach(ref.ref)}
                  disabled={disabled}
                  title={t('Remove from this person (the photo itself stays in the tree)')}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <p className="flex items-start gap-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      {attaching && (
        <div className="space-y-3 rounded-md border bg-muted/30 p-3">
          <p className="text-sm text-muted-foreground">
            {t('The same photo can sit on several records — a wedding picture belongs to both spouses.')}
          </p>
          <MediaSelector
            value={attachHandle}
            onChange={setAttachHandle}
            label=""
            excludeHandles={refs.map((ref) => ref.ref)}
            disabled={busy}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setAttaching(false)
                setAttachHandle(undefined)
              }}
              disabled={busy}
            >
              {t('Cancel')}
            </Button>
            <Button type="button" size="sm" onClick={attach} disabled={busy || !attachHandle}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('Attach')}
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => setAttaching(true)}
          disabled={disabled || attaching}
        >
          <Link2 className="mr-2 h-4 w-4" />
          {t('Attach existing')}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInput.current?.click()}
          disabled={disabled}
        >
          {busy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="mr-2 h-4 w-4" />
          )}
          {t('Upload photo')}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) upload(file)
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
