'use client'

import { use } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { useSource, useUpdateSource } from '@/hooks/use-sources'
import { grampsUpdatePayload } from '@/lib/api/gramps-write'
import { SourceFormSchema, type SourceForm } from '@/lib/schemas/source'
import type { Source } from '@/types/models'
import { t } from '@/lib/i18n'

interface EditSourcePageProps {
  params: Promise<{ handle: string }>
}

export default function EditSourcePage({ params }: EditSourcePageProps) {
  const { handle } = use(params)
  const { data: source, isLoading } = useSource(handle)

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{t('Loading source...')}</p>
        </div>
      </div>
    )
  }

  if (!source) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Source not found')}</h2>
          <p className="mb-4 text-muted-foreground">
            {t("The source you're trying to edit doesn't exist.")}
          </p>
          <Button asChild>
            <Link href="/sources">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Sources')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  // The form is a separate component so it MOUNTS with the source already in
  // hand: `defaultValues` is then simply correct, and no seeding arrives after
  // mount for a controlled field to miss.
  return <EditSourceForm source={source} handle={handle} />
}

function EditSourceForm({ source, handle }: { source: Source; handle: string }) {
  const router = useRouter()
  const updateSourceMutation = useUpdateSource()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<SourceForm>({
    resolver: zodResolver(SourceFormSchema),
    defaultValues: {
      title: source.title || '',
      author: source.author || '',
      pubinfo: source.pubinfo || '',
      abbrev: source.abbrev || '',
      private: source.private || false,
    },
  })

  const isPrivate = watch('private')

  const onSubmit = async (data: SourceForm) => {
    // PUT replaces the source, so send the whole fetched object with these
    // fields merged in — see `grampsUpdatePayload`.
    const result = await updateSourceMutation.mutateAsync({
      handle,
      data: grampsUpdatePayload(source, 'Source', {
        title: data.title,
        author: data.author ?? '',
        pubinfo: data.pubinfo ?? '',
        abbrev: data.abbrev ?? '',
        private: data.private ?? false,
      }),
    })
    if ('data' in result || !('error' in result)) {
      router.push(`/sources/${handle}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/sources/${handle}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back to Source')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Edit Source')}</h1>
          <p className="text-muted-foreground">{source.gramps_id}</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Source Information')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">
                {t('Title')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                placeholder={t('Enter source title')}
                {...register('title')}
                aria-invalid={!!errors.title}
              />
              {errors.title && (
                <p className="text-sm text-destructive">{t(errors.title.message ?? '')}</p>
              )}
            </div>

            {/* Author */}
            <div className="space-y-2">
              <Label htmlFor="author">{t('Author')}</Label>
              <Input
                id="author"
                placeholder={t('Enter author name')}
                {...register('author')}
              />
              {errors.author && (
                <p className="text-sm text-destructive">{t(errors.author.message ?? '')}</p>
              )}
            </div>

            {/* Publication Info */}
            <div className="space-y-2">
              <Label htmlFor="pubinfo">{t('Publication Information')}</Label>
              <Textarea
                id="pubinfo"
                placeholder={t('Enter publication details (publisher, date, location, etc.)')}
                rows={3}
                {...register('pubinfo')}
              />
              {errors.pubinfo && (
                <p className="text-sm text-destructive">{t(errors.pubinfo.message ?? '')}</p>
              )}
            </div>

            {/* Abbreviation */}
            <div className="space-y-2">
              <Label htmlFor="abbrev">{t('Abbreviation')}</Label>
              <Input
                id="abbrev"
                placeholder={t('Enter short abbreviation')}
                {...register('abbrev')}
              />
              {errors.abbrev && (
                <p className="text-sm text-destructive">{t(errors.abbrev.message ?? '')}</p>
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
            <Link href={`/sources/${handle}`}>{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('Saving...') : t('Save Changes')}
          </Button>
        </div>
      </form>
    </div>
  )
}
