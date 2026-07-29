'use client'

/**
 * Compose a Memory. One type — no photo/story/recipe picker. The thing that
 * matters is "who is this about?": tagging anchors the memory to people in
 * the gia phả, so it lands on their Memory Walls. An untagged memory is
 * allowed but gently nudged, because it deposits nowhere.
 */

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useCreatePost } from '@/hooks/use-social'
import type { TaggablePerson } from '@/hooks/use-home-data'
import type { PostCreateInput } from '@/types/social'
import { PersonTagPicker } from './person-tag-picker'

const composeSchema = z
  .object({
    title: z.string().max(160).optional(),
    body: z.string().max(8000).optional(),
  })
  .refine((data) => Boolean(data.title?.trim() || data.body?.trim()), {
    message: 'Write a little something first.',
    path: ['body'],
  })

type ComposeValues = z.infer<typeof composeSchema>

export function ComposeDialog({
  open,
  onOpenChange,
  about,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pre-tag the memory (e.g. composing from a person's wall). */
  about?: TaggablePerson
}) {
  const createPost = useCreatePost()
  const [tagged, setTagged] = useState<TaggablePerson[]>([])
  const [withPhoto, setWithPhoto] = useState(false)

  const form = useForm<ComposeValues>({
    resolver: zodResolver(composeSchema),
    defaultValues: { title: '', body: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset({ title: '', body: '' })
      setTagged(about ? [about] : [])
      setWithPhoto(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, about?.handle])

  const onSubmit = (values: ComposeValues) => {
    const input: PostCreateInput = {
      kind: 'memory',
      title: values.title?.trim() || undefined,
      body: values.body?.trim() || undefined,
      photoTone: withPhoto ? 'warm' : undefined,
      personHandles: tagged.map((p) => p.handle),
    }
    createPost.mutate(input, { onSuccess: () => onOpenChange(false) })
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
            What do you remember?
          </DialogTitle>
          <DialogDescription
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 14,
              color: 'var(--vf-fg-3)',
            }}
          >
            A small thing is enough. Tag who it&apos;s about, and it&apos;s kept on their page.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <Input placeholder="A title, if it wants one" {...form.register('title')} />
          <Textarea
            rows={5}
            placeholder="The memory, in your words…"
            {...form.register('body')}
          />
          {form.formState.errors.body ? (
            <div style={{ fontSize: 12, color: 'var(--lacquer-600)' }}>
              {form.formState.errors.body.message}
            </div>
          ) : null}

          <PersonTagPicker selected={tagged} onChange={setTagged} />
          {tagged.length === 0 ? (
            <div
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontStyle: 'italic',
                fontSize: 12.5,
                color: 'var(--vf-fg-4)',
              }}
            >
              Untagged memories stay in the feed but don&apos;t reach anyone&apos;s page.
            </div>
          ) : null}

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              color: 'var(--vf-fg-2)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={withPhoto}
              onChange={(e) => setWithPhoto(e.target.checked)}
            />
            Add a photo
            <span style={{ fontSize: 11, color: 'var(--vf-fg-4)' }}>(upload coming soon)</span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              className="vf-btn vf-btn-ghost"
              style={{ fontSize: 13 }}
              onClick={() => onOpenChange(false)}
            >
              Not now
            </button>
            <button
              type="submit"
              className="vf-btn vf-btn-primary"
              style={{ fontSize: 13 }}
              disabled={createPost.isPending}
            >
              {createPost.isPending ? 'Keeping…' : 'Keep this memory'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
