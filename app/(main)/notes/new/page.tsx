'use client'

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
import { useCreateNote } from '@/hooks/use-notes'
import { NoteFormSchema, type NoteForm, NoteTypeSchema } from '@/lib/schemas/note'
import { getNoteIcon } from '@/lib/api/notes'
import { createdHandle } from '@/lib/api/gramps-write'
import { t } from '@/lib/i18n'

const NOTE_TYPES = NoteTypeSchema.options

export default function NewNotePage() {
  const router = useRouter()
  const createNoteMutation = useCreateNote()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<NoteForm>({
    resolver: zodResolver(NoteFormSchema),
    defaultValues: {
      type: 'General',
      text: '',
      format: 'plain',
      private: false,
    },
  })

  const noteType = watch('type')
  const noteFormat = watch('format')
  const isPrivate = watch('private')

  const onSubmit = async (data: NoteForm) => {
    // The form's shape is not the wire's: Gramps wants `text` as a StyledText
    // object and `format` as an int (0 flowed, 1 pre-formatted). Posting the
    // form values straight through drew "Schema validation failed" (400), so
    // no note could be created here at all.
    const result = await createNoteMutation.mutateAsync({
      _class: 'Note',
      type: data.type,
      text: { _class: 'StyledText', string: data.text },
      format: data.format === 'styled' ? 1 : 0,
      private: data.private ?? false,
    })
    if ('data' in result && result.data) {
      // A create answers with the committed transaction, not the new
      // object — see `createdHandle`.
      const handle = createdHandle(result.data)
      router.push(handle ? `/notes/${handle}` : '/notes')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/notes">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back to Notes')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Create Note')}</h1>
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
                <p className="text-sm text-destructive">{t(errors.type.message ?? '')}</p>
              )}
            </div>

            {/* Format */}
            <div className="space-y-2">
              <Label htmlFor="format">{t('Format')}</Label>
              <Select value={noteFormat} onValueChange={(value) => setValue('format', value as any)}>
                <SelectTrigger id="format">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="plain">{t('Plain Text')}</SelectItem>
                  <SelectItem value="styled">{t('Styled Text (Gramps)')}</SelectItem>
                </SelectContent>
              </Select>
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
            <Link href="/notes">{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('Creating...') : t('Create Note')}
          </Button>
        </div>
      </form>
    </div>
  )
}
