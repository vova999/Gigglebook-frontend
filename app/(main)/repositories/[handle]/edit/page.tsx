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
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRepository, useUpdateRepository } from '@/hooks/use-repositories'
import { RepositoryFormSchema, type RepositoryForm, RepositoryTypeSchema } from '@/lib/schemas/repository'
import { getRepositoryIcon } from '@/lib/api/repositories'

const REPOSITORY_TYPES = RepositoryTypeSchema.options

interface EditRepositoryPageProps {
  params: Promise<{ handle: string }>
}

export default function EditRepositoryPage({ params }: EditRepositoryPageProps) {
  const { handle } = use(params)
  const router = useRouter()
  const { data: repository, isLoading } = useRepository(handle)
  const updateRepositoryMutation = useUpdateRepository()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<RepositoryForm>({
    resolver: zodResolver(RepositoryFormSchema),
    values: repository
      ? {
          name: repository.name || '',
          type: repository.type || 'Library',
          private: repository.private || false,
        }
      : undefined,
  })

  const repositoryType = watch('type')
  const isPrivate = watch('private')

  const onSubmit = async (data: RepositoryForm) => {
    const result = await updateRepositoryMutation.mutateAsync({
      handle,
      data,
    })
    if ('data' in result || !('error' in result)) {
      router.push(`/repositories/${handle}`)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading repository...</p>
        </div>
      </div>
    )
  }

  if (!repository) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">Repository not found</h2>
          <p className="mb-4 text-muted-foreground">
            The repository you're trying to edit doesn't exist.
          </p>
          <Button asChild>
            <Link href="/repositories">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Repositories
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
              <Link href={`/repositories/${handle}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Repository
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Edit Repository</h1>
          <p className="text-muted-foreground">{repository.gramps_id}</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Repository Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder="Enter repository name"
                {...register('name')}
                aria-invalid={!!errors.name}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            {/* Type */}
            <div className="space-y-2">
              <Label htmlFor="type">Type</Label>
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
                <p className="text-sm text-destructive">{errors.type.message}</p>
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
            <Link href={`/repositories/${handle}`}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  )
}
