'use client'

import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft, Edit, Trash2, FileText, Building, MapPin, Link as LinkIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { usePermission } from '@/contexts/auth-context'
import { useRepository, useDeleteRepository } from '@/hooks/use-repositories'
import { getRepositoryIcon } from '@/lib/api/repositories'
import { useRouter } from 'next/navigation'
import { NotesManager } from '@/components/entity/notes-manager'
import { URLsManager } from '@/components/entity/urls-manager'
import { TagsManager } from '@/components/entity/tags-manager'
import { t } from '@/lib/i18n'

interface RepositoryPageProps {
  params: Promise<{ handle: string }>
}

export default function RepositoryPage({ params }: RepositoryPageProps) {
  const { handle } = use(params)
  const router = useRouter()
  const canEdit = usePermission('canEdit')

  const { data: repository, isLoading } = useRepository(handle)
  const deleteRepositoryMutation = useDeleteRepository()

  const handleDelete = async () => {
    const result = await deleteRepositoryMutation.mutateAsync(handle)
    if ('data' in result || !('error' in result)) {
      router.push('/repositories')
    }
  }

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
            {t("The repository you're looking for doesn't exist.")}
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/repositories">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back')}
              </Link>
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-4xl">{getRepositoryIcon(repository.type)}</span>
            <h1 className="text-3xl font-bold tracking-tight">
              {repository.name || t('Unnamed Repository')}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {repository.gramps_id}
            </Badge>
            {repository.type && <Badge>{t(repository.type)}</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <Button asChild>
              <Link href={`/repositories/${handle}/edit`}>
                <Edit className="mr-2 h-4 w-4" />
                {t('Edit')}
              </Link>
            </Button>
          )}
          {canEdit && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t('Delete')}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('Delete Repository?')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('This will permanently delete this repository. This action cannot be undone.')}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete}>{t('Delete')}</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <Separator />

      {/* Repository Details */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Repository Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              {t('Repository Information')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {repository.name && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Name')}</dt>
                <dd className="text-base">{repository.name}</dd>
              </div>
            )}
            {repository.type && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Type')}</dt>
                <dd className="flex items-center gap-2 text-base">
                  {getRepositoryIcon(repository.type)} {t(repository.type)}
                </dd>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Address */}
        {repository.address_list && repository.address_list.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                {t('Address')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                {t('{n} addresses', { n: repository.address_list.length })}
              </p>
            </CardContent>
          </Card>
        )}

      </div>

      {/* Entity Managers */}
      <NotesManager notes={repository.note_list?.map((ref) => ref.ref) || []} readOnly />

      <URLsManager urls={repository.urls || []} readOnly />

      <TagsManager tags={repository.tags || []} readOnly />
    </div>
  )
}
