'use client'

import { use } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SourceSelector } from '@/components/forms/source-selector'
import { useCitation, useUpdateCitation } from '@/hooks/use-citations'
import { citationDate, citationDateText } from '@/lib/api/citations'
import { grampsUpdatePayload } from '@/lib/api/gramps-write'
import { CitationFormSchema, type CitationForm } from '@/lib/schemas/citation'
import type { Citation } from '@/types/models'
import { t } from '@/lib/i18n'

interface EditCitationPageProps {
  params: Promise<{ handle: string }>
}

// Confidence level labels — English keys, translated where they are shown.
const CONFIDENCE_LABELS: Record<number, string> = {
  0: 'Very Low',
  1: 'Low',
  2: 'Normal',
  3: 'High',
  4: 'Very High',
}

export default function EditCitationPage({ params }: EditCitationPageProps) {
  const { handle } = use(params)
  const { data: citation, isLoading } = useCitation(handle)

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{t('Loading citation...')}</p>
        </div>
      </div>
    )
  }

  if (!citation) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Citation not found')}</h2>
          <p className="mb-4 text-muted-foreground">
            {t("The citation you're trying to edit doesn't exist.")}
          </p>
          <Button asChild>
            <Link href="/citations">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Citations')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  // The form is a separate component so it MOUNTS with the citation already in
  // hand: `defaultValues` is then simply correct, and the controlled source
  // and confidence fields no longer miss seeding that arrives after mount.
  return <EditCitationForm citation={citation} handle={handle} />
}

function EditCitationForm({ citation, handle }: { citation: Citation; handle: string }) {
  const router = useRouter()
  const updateCitationMutation = useUpdateCitation()

  const recordedDate = citationDateText(citation)

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<CitationForm>({
    resolver: zodResolver(CitationFormSchema),
    defaultValues: {
      source_handle: citation.source_handle,
      page: citation.page || '',
      date: recordedDate,
      confidence: citation.confidence ?? 2,
      private: citation.private || false,
    },
  })

  const isPrivate = watch('private')

  const onSubmit = async (data: CitationForm) => {
    // PUT replaces the citation, so send the whole fetched object with these
    // fields merged in — see `grampsUpdatePayload`.
    const result = await updateCitationMutation.mutateAsync({
      handle,
      data: grampsUpdatePayload(citation, 'Citation', {
        source_handle: data.source_handle,
        page: data.page ?? '',
        confidence: data.confidence,
        private: data.private ?? false,
        // A recorded date this field cannot spell seeds empty (see
        // `citationDateText`); rewriting it only when the text actually
        // changed lets such a date survive an edit to any other field.
        ...(data.date === recordedDate ? {} : { date: citationDate(data.date ?? '') }),
      }),
    })
    if ('data' in result || !('error' in result)) {
      router.push(`/citations/${handle}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/citations/${handle}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back to Citation')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Edit Citation')}</h1>
          <p className="text-muted-foreground">{citation.gramps_id}</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Citation Information')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Source */}
            <div className="space-y-2">
              <Controller
                name="source_handle"
                control={control}
                render={({ field }) => (
                  <SourceSelector
                    value={field.value}
                    onChange={field.onChange}
                    label={t('Source')}
                    placeholder={t('Select a source...')}
                  />
                )}
              />
              {errors.source_handle && (
                <p className="text-sm text-destructive">{t(errors.source_handle.message ?? '')}</p>
              )}
            </div>

            {/* Page */}
            <div className="space-y-2">
              <Label htmlFor="page">{t('Page / Location')}</Label>
              <Input
                id="page"
                placeholder={t('e.g., p. 42, vol. 3, or Record 123')}
                {...register('page')}
              />
              {errors.page && (
                <p className="text-sm text-destructive">{t(errors.page.message ?? '')}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {t('Specify where in the source this citation refers to')}
              </p>
            </div>

            {/* Date */}
            <div className="space-y-2">
              <Label htmlFor="date">{t('Date')}</Label>
              <Input
                id="date"
                placeholder={t('e.g., 1850-01-15')}
                {...register('date')}
              />
              {errors.date && (
                <p className="text-sm text-destructive">{t(errors.date.message ?? '')}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {t('Optional date associated with this citation')}
              </p>
            </div>

            {/* Confidence */}
            <div className="space-y-2">
              <Label htmlFor="confidence">{t('Confidence Level')}</Label>
              {/* `Controller`, not `watch` + `setValue`: a controlled Select is
                  driven by the value React hands it, so it needs the field
                  registered rather than read. */}
              <Controller
                control={control}
                name="confidence"
                render={({ field }) => (
                  <Select
                    value={String(field.value)}
                    onValueChange={(value) => field.onChange(parseInt(value))}
                  >
                    <SelectTrigger id="confidence">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(CONFIDENCE_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {t(label)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.confidence && (
                <p className="text-sm text-destructive">{t(errors.confidence.message ?? '')}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {t("How confident you are in this citation's accuracy")}
              </p>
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
            <Link href={`/citations/${handle}`}>{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('Saving...') : t('Save Changes')}
          </Button>
        </div>
      </form>
    </div>
  )
}
