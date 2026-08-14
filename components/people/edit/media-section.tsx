'use client'

/**
 * The person's photos.
 *
 * `media_list` is a list of references to Media rows; by Gramps convention
 * the FIRST reference is the portrait, so "set as portrait" is a reorder,
 * not a flag. Removing detaches the reference only — the photo may hang on
 * other records (the wedding picture is on both spouses). Uploading creates
 * the Media row first (see mediaApi.uploadMedia), then rewrites the person.
 */

import * as React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Link2, Loader2, Star, TriangleAlert, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MediaSelector } from '@/components/forms/media-selector'
import { mediaApi } from '@/lib/api/media'
import {
  withMediaRefAdded,
  withMediaRefRemoved,
  withPortrait,
} from '@/lib/people/edit-lists'
import { useUpdatePerson } from '@/hooks/use-people'
import { EditSection } from './section'
import type { Person } from '@/types/models'

export function MediaSection({ person, refreshing }: { person: Person; refreshing?: boolean }) {
  const queryClient = useQueryClient()
  const updatePerson = useUpdatePerson()
  const refs = person.media_list ?? []

  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [attachOpen, setAttachOpen] = React.useState(false)
  const [attachHandle, setAttachHandle] = React.useState<string | undefined>()
  const fileInput = React.useRef<HTMLInputElement>(null)

  const disabled = busy || updatePerson.isPending || !!refreshing

  const putPerson = async (data: Person) => {
    await updatePerson.mutateAsync({ handle: person.handle, data })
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
    }, 'Could not upload the photo.')

  const attach = () =>
    run(async () => {
      if (!attachHandle) return
      await putPerson(withMediaRefAdded(person, attachHandle))
      setAttachOpen(false)
      setAttachHandle(undefined)
    }, 'Could not attach the photo.')

  const setPortrait = (handle: string) =>
    run(() => putPerson(withPortrait(person, handle)), 'Could not set the portrait.')

  const detach = (handle: string) =>
    run(() => putPerson(withMediaRefRemoved(person, handle)), 'Could not remove the photo.')

  return (
    <EditSection
      title="Photos"
      description="The first photo is the portrait shown on their page and tree card."
    >
      {refs.length === 0 && <p className="text-sm text-muted-foreground">No photos attached yet.</p>}

      {refs.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {refs.map((ref, index) => (
            <div key={ref.ref} className="group relative overflow-hidden rounded-md border">
              {/* eslint-disable-next-line @next/next/no-img-element -- authenticated API thumbnail */}
              <img
                src={mediaApi.getMediaThumbnailUrl(ref.ref, 300)}
                alt=""
                className="aspect-square w-full object-cover"
              />
              {index === 0 && (
                <Badge className="absolute left-1.5 top-1.5" variant="secondary">
                  Portrait
                </Badge>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/60 to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                {index !== 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-7 px-2"
                    onClick={() => setPortrait(ref.ref)}
                    disabled={disabled}
                    title="Set as portrait"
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
                  title="Remove from this person (the photo itself stays in the tree)"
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

      <div className="flex justify-end gap-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => setAttachOpen(true)}
          disabled={disabled}
        >
          <Link2 className="mr-2 h-4 w-4" />
          Attach existing
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInput.current?.click()}
          disabled={disabled}
        >
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-2 h-4 w-4" />}
          Upload photo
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

      <Dialog open={attachOpen} onOpenChange={(open) => !busy && setAttachOpen(open)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Attach a photo already in the tree</DialogTitle>
            <DialogDescription>
              The same photo can sit on several records — a wedding picture belongs to both
              spouses.
            </DialogDescription>
          </DialogHeader>
          <MediaSelector
            value={attachHandle}
            onChange={setAttachHandle}
            label=""
            excludeHandles={refs.map((ref) => ref.ref)}
            disabled={busy}
          />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setAttachOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="button" onClick={attach} disabled={busy || !attachHandle}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Attach
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </EditSection>
  )
}
