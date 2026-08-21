'use client'

import { use } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useNote, useUpdateNote } from '@/hooks/use-notes'
import { grampsUpdatePayload } from '@/lib/api/gramps-write'
import { NoteFormSchema, type NoteForm, NoteTypeSchema } from '@/lib/schemas/note'
import { getNoteIcon } from '@/lib/api/notes'
import type { Note } from '@/types/models'
import { t } from '@/lib/i18n'

/**
 * The types to offer for a note that currently has `current`.
 *
 * Gramps accepts any type string and real trees are full of ones this list
 * never had — "Name Note", "Source Reference Note", "Attribute Note". Such a
 * note showed an EMPTY type selector, so saving any other field could only
 * downgrade its type.
 */
function noteTypeOptions(current?: string): string[] {
  const types: string[] = [...NoteTypeSchema.options]
  if (current && !types.includes(current)) return [current, ...types]
  return types
}

interface EditNotePageProps {
  params: Promise<{ handle: string }>
}

export default function EditNotePage({ params }: EditNotePageProps) {
  const { handle } = use(params)
  const { data: note, isLoading } = useNote(handle)

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{t('Loading note...')}</p>
        </div>
      </div>
    )
  }

  if (!note) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Note not found')}</h2>
          <p className="mb-4 text-muted-foreground">
            {t("The note you're trying to edit doesn't exist.")}
          </p>
          <Button asChild>
            <Link href="/notes">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Notes')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  // The form is a separate component so it MOUNTS with the note already in
  // hand: `defaultValues` is then simply correct, and the controlled type and
  // format selectors no longer miss seeding that arrives after mount.
  return <EditNoteForm note={note} handle={handle} />
}

function EditNoteForm({ note, handle }: { note: Note; handle: string }) {
  const router = useRouter()
  const updateNoteMutation = useUpdateNote()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<NoteForm>({
    resolver: zodResolver(NoteFormSchema),
    defaultValues: {
      type: note.type || 'General',
      text: note.text?.string || '',
      // Gramps records `format` as an int — 0 flowed, 1 pre-formatted — so a
      // pre-formatted note used to read back as the number 1, match no option
      // and show the selector empty.
      format: note.format === 1 ? 'styled' : 'plain',
      private: note.private || false,
    },
  })

  const isPrivate = watch('private')

  const onSubmit = async (data: NoteForm) => {
    // PUT replaces the note, so send the whole fetched object with these
    // fields merged in — see `grampsUpdatePayload`. The text keeps its
    // existing StyledText wrapper: only its `string` is edited here, and
    // replacing the object would drop the inline tags that carry its links.
    // `format` is an int on the wire — 0 flowed, 1 pre-formatted.
    const result = await updateNoteMutation.mutateAsync({
      handle,
      data: grampsUpdatePayload(note, 'Note', {
        type: data.type,
        text: { ...note.text, _class: 'StyledText', string: data.text },
        format: data.format === 'styled' ? 1 : 0,
        private: data.private ?? false,
      }),
    })
    if ('data' in result || !('error' in result)) {
      router.push(`/notes/${handle}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/notes/${handle}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back to Note')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Edit Note')}</h1>
          <p className="text-muted-foreground">{note.gramps_id}</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Note Information')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Type */}
            <div className="space-y-2">
              <Label htmlFor="type">{t('Type')}</Label>
              {/* `Controller`, not `watch` + `setValue`: a controlled Select is
                  driven by the value React hands it, so it needs the field
                  registered rather than read. */}
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value ?? ''} onValueChange={field.onChange}>
                    <SelectTrigger id="type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {noteTypeOptions(note.type).map((type) => (
                        <SelectItem key={type} value={type}>
                          <div className="flex items-center gap-2">
                            <span>{getNoteIcon(type)}</span>
                            <span>{t(type)}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.type && (
                <p className="text-sm text-destructive">{t(errors.type.message ?? '')}</p>
              )}
            </div>

            {/* Format */}
            <div className="space-y-2">
              <Label htmlFor="format">{t('Format')}</Label>
              <Controller
                control={control}
                name="format"
                render={({ field }) => (
                  <Select value={field.value ?? ''} onValueChange={field.onChange}>
                    <SelectTrigger id="format">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="plain">{t('Plain Text')}</SelectItem>
                      <SelectItem value="styled">{t('Styled Text (Gramps)')}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.format && (
                <p className="text-sm text-destructive">{t(errors.format.message ?? '')}</p>
              )}
            </div>

            {/* Text */}
            <div className="space-y-2">
              <Label htmlFor="text">
                {t('Note Text')} <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="text"
                placeholder={t('Enter your note text...')}
                rows={12}
                {...register('text')}
                aria-invalid={!!errors.text}
                className="font-mono"
              />
              {errors.text && (
                <p className="text-sm text-destructive">{t(errors.text.message ?? '')}</p>
              )}
            </div>

            {/* Private */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="private"
                checked={isPrivate}
                onCheckedChange={(checked) => setValue('private', checked as boolean)}
              />
              <Label
                htmlFor="private"
                className="cursor-pointer font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {t('Mark as private')}
              </Label>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="outline" asChild>
            <Link href={`/notes/${handle}`}>{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('Saving...') : t('Save Changes')}
          </Button>
        </div>
      </form>
    </div>
  )
}
