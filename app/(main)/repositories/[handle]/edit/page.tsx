'use client'

import { use } from 'react'
import { Controller, useForm } from 'react-hook-form'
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
import { useRepository, useUpdateRepository } from '@/hooks/use-repositories'
import { grampsUpdatePayload } from '@/lib/api/gramps-write'
import { RepositoryFormSchema, type RepositoryForm, RepositoryTypeSchema } from '@/lib/schemas/repository'
import { getRepositoryIcon } from '@/lib/api/repositories'
import type { Repository } from '@/types/models'
import { t } from '@/lib/i18n'

/**
 * The types to offer for a repository that currently has `current`.
 *
 * Gramps accepts custom type strings, and a tree imported from the desktop app
 * is free to carry one. It has to appear in the list or the selector renders
 * blank and saving any other field silently rewrites the type.
 */
function repositoryTypeOptions(current?: string): string[] {
  const types: string[] = [...RepositoryTypeSchema.options]
  if (current && !types.includes(current)) return [current, ...types]
  return types
}

interface EditRepositoryPageProps {
  params: Promise<{ handle: string }>
}

export default function EditRepositoryPage({ params }: EditRepositoryPageProps) {
  const { handle } = use(params)
  const { data: repository, isLoading } = useRepository(handle)

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{t('Loading repository...')}</p>
        </div>
      </div>
    )
  }

  if (!repository) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Repository not found')}</h2>
          <p className="mb-4 text-muted-foreground">
            {t("The repository you're trying to edit doesn't exist.")}
          </p>
          <Button asChild>
            <Link href="/repositories">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Repositories')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  // The form is a separate component so it MOUNTS with the repository already
  // in hand: `defaultValues` is then simply correct, and the controlled type
  // selector no longer misses seeding that arrives after mount.
  return <EditRepositoryForm repository={repository} handle={handle} />
}

function EditRepositoryForm({ repository, handle }: { repository: Repository; handle: string }) {
  const router = useRouter()
  const updateRepositoryMutation = useUpdateRepository()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<RepositoryForm>({
    resolver: zodResolver(RepositoryFormSchema),
    defaultValues: {
      name: repository.name || '',
      type: repository.type || 'Library',
      private: repository.private || false,
    },
  })

  const isPrivate = watch('private')

  const onSubmit = async (data: RepositoryForm) => {
    // PUT replaces the repository, so send the whole fetched object with these
    // fields merged in — see `grampsUpdatePayload`.
    const result = await updateRepositoryMutation.mutateAsync({
      handle,
      data: grampsUpdatePayload(repository, 'Repository', {
        name: data.name,
        type: data.type ?? '',
        private: data.private ?? false,
      }),
    })
    if ('data' in result || !('error' in result)) {
      router.push(`/repositories/${handle}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/repositories/${handle}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back to Repository')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Edit Repository')}</h1>
          <p className="text-muted-foreground">{repository.gramps_id}</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Repository Information')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                {t('Name')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder={t('Enter repository name')}
                {...register('name')}
                aria-invalid={!!errors.name}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{t(errors.name.message ?? '')}</p>
              )}
            </div>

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
                      {repositoryTypeOptions(repository.type).map((type) => (
                        <SelectItem key={type} value={type}>
                          <div className="flex items-center gap-2">
                            <span>{getRepositoryIcon(type)}</span>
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
            <Link href={`/repositories/${handle}`}>{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('Saving...') : t('Save Changes')}
          </Button>
        </div>
      </form>
    </div>
  )
}
