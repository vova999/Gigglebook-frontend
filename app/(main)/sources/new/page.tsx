'use client'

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
import { useCreateSource } from '@/hooks/use-sources'
import { SourceFormSchema, type SourceForm } from '@/lib/schemas/source'
import { createdHandle } from '@/lib/api/gramps-write'
import { t } from '@/lib/i18n'

export default function NewSourcePage() {
  const router = useRouter()
  const createSourceMutation = useCreateSource()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<SourceForm>({
    resolver: zodResolver(SourceFormSchema),
    defaultValues: {
      title: '',
      author: '',
      pubinfo: '',
      abbrev: '',
      private: false,
    },
  })

  const isPrivate = watch('private')

  const onSubmit = async (data: SourceForm) => {
    const result = await createSourceMutation.mutateAsync(data)
    if ('data' in result && result.data) {
      // A create answers with the committed transaction, not the new
      // object — see `createdHandle`.
      const handle = createdHandle(result.data)
      router.push(handle ? `/sources/${handle}` : '/sources')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/sources">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back to Sources')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Create Source')}</h1>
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
            <Link href="/sources">{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('Creating...') : t('Create Source')}
          </Button>
        </div>
      </form>
    </div>
  )
}
