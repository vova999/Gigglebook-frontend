'use client'

import { use } from 'react'
import { useForm } from 'react-hook-form'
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
import { NoteFormSchema, type NoteForm, NoteTypeSchema } from '@/lib/schemas/note'
import { getNoteIcon } from '@/lib/api/notes'

const NOTE_TYPES = NoteTypeSchema.options

interface EditNotePageProps {
  params: Promise<{ handle: string }>
}

export default function EditNotePage({ params }: EditNotePageProps) {
  const { handle } = use(params)
  const router = useRouter()
  const { data: note, isLoading } = useNote(handle)
  const updateNoteMutation = useUpdateNote()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<NoteForm>({
    resolver: zodResolver(NoteFormSchema),
    values: note
      ? {
          type: note.type || 'General',
          text: note.text?.string || '',
          format: (note.format || 'plain') as 'plain' | 'markdown' | 'styled',
          private: note.private || false,
        }
      : undefined,
  })

  const noteType = watch('type')
  const noteFormat = watch('format')
  const isPrivate = watch('private')

  const onSubmit = async (data: NoteForm) => {
    const result = await updateNoteMutation.mutateAsync({
      handle,
      data,
    })
    if ('data' in result || !('error' in result)) {
      router.push(`/notes/${handle}`)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading note...</p>
        </div>
      </div>
    )
  }

  if (!note) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">Note not found</h2>
          <p className="mb-4 text-muted-foreground">
            The note you're trying to edit doesn't exist.
          </p>
          <Button asChild>
            <Link href="/notes">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Notes
            </Link>
          </Button>
        </div>
      </div>
    )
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
                Back to Note
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Edit Note</h1>
          <p className="text-muted-foreground">{note.gramps_id}</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Note Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Type */}
            <div className="space-y-2">
              <Label htmlFor="type">Type</Label>
              <Select value={noteType} onValueChange={(value) => setValue('type', value)}>
                <SelectTrigger id="type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NOTE_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      <div className="flex items-center gap-2">
                        <span>{getNoteIcon(type)}</span>
                        <span>{type}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.type && (
                <p className="text-sm text-destructive">{errors.type.message}</p>
              )}
            </div>

            {/* Format */}
            <div className="space-y-2">
              <Label htmlFor="format">Format</Label>
              <Select value={noteFormat} onValueChange={(value) => setValue('format', value as any)}>
                <SelectTrigger id="format">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="plain">Plain Text</SelectItem>
                  <SelectItem value="markdown">Markdown</SelectItem>
                  <SelectItem value="styled">Styled Text (Gramps)</SelectItem>
                </SelectContent>
              </Select>
              {errors.format && (
                <p className="text-sm text-destructive">{errors.format.message}</p>
              )}
            </div>

            {/* Text */}
            <div className="space-y-2">
              <Label htmlFor="text">
                Note Text <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="text"
                placeholder="Enter your note text..."
                rows={12}
                {...register('text')}
                aria-invalid={!!errors.text}
                className="font-mono"
              />
              {errors.text && (
                <p className="text-sm text-destructive">{errors.text.message}</p>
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
                Mark as private
              </Label>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="outline" asChild>
            <Link href={`/notes/${handle}`}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  )
}
