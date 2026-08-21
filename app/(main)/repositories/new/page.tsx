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
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCreateRepository } from '@/hooks/use-repositories'
import { RepositoryFormSchema, type RepositoryForm, RepositoryTypeSchema } from '@/lib/schemas/repository'
import { getRepositoryIcon } from '@/lib/api/repositories'
import { createdHandle } from '@/lib/api/gramps-write'
import { t } from '@/lib/i18n'

const REPOSITORY_TYPES = RepositoryTypeSchema.options

export default function NewRepositoryPage() {
  const router = useRouter()
  const createRepositoryMutation = useCreateRepository()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<RepositoryForm>({
    resolver: zodResolver(RepositoryFormSchema),
    defaultValues: {
      name: '',
      type: 'Library',
      private: false,
    },
  })

  const repositoryType = watch('type')
  const isPrivate = watch('private')

  const onSubmit = async (data: RepositoryForm) => {
    const result = await createRepositoryMutation.mutateAsync(data)
    if ('data' in result && result.data) {
      // A create answers with the committed transaction, not the new
      // object — see `createdHandle`.
      const handle = createdHandle(result.data)
      router.push(handle ? `/repositories/${handle}` : '/repositories')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/repositories">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back to Repositories')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Create Repository')}</h1>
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
              <Select value={repositoryType} onValueChange={(value) => setValue('type', value)}>
                <SelectTrigger id="type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPOSITORY_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      <div className="flex items-center gap-2">
                        <span>{getRepositoryIcon(type)}</span>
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
            <Link href="/repositories">{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('Creating...') : t('Create Repository')}
          </Button>
        </div>
      </form>
    </div>
  )
}
