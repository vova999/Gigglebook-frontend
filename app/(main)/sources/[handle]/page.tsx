'use client'

import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft, Edit, Trash2, FileText, Book, Building } from 'lucide-react'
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
import { useSource, useDeleteSource } from '@/hooks/use-sources'
import { useRouter } from 'next/navigation'
import { NotesManager } from '@/components/entity/notes-manager'
import { MediaManager } from '@/components/entity/media-manager'
import { TagsManager } from '@/components/entity/tags-manager'
import { t } from '@/lib/i18n'

interface SourcePageProps {
  params: Promise<{ handle: string }>
}

export default function SourcePage({ params }: SourcePageProps) {
  const { handle } = use(params)
  const router = useRouter()
  const canEdit = usePermission('canEdit')

  const { data: source, isLoading } = useSource(handle)
  const deleteSourceMutation = useDeleteSource()

  const handleDelete = async () => {
    const result = await deleteSourceMutation.mutateAsync(handle)
    if ('data' in result || !('error' in result)) {
      router.push('/sources')
    }
  }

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
          <p className="mb-4 text-muted-foreground">{t("The source you're looking for doesn't exist.")}</p>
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/sources">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            {source.title || t('Untitled Source')}
          </h1>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {source.gramps_id}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <Button asChild>
              <Link href={`/sources/${handle}/edit`}>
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
                  <AlertDialogTitle>{t('Delete Source?')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('This will permanently delete this source. This action cannot be undone.')}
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

      {/* Main Content */}
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Source Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Book className="h-5 w-5" />
                {t('Source Information')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {source.title && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">{t('Title')}</dt>
                  <dd className="text-base">{source.title}</dd>
                </div>
              )}
              {source.author && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">{t('Author')}</dt>
                  <dd className="text-base">{source.author}</dd>
                </div>
              )}
              {source.pubinfo && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">{t('Publication Info')}</dt>
                  <dd className="text-base">{source.pubinfo}</dd>
                </div>
              )}
              {source.abbrev && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">{t('Abbreviation')}</dt>
                  <dd className="text-base">{source.abbrev}</dd>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Repositories */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                {t('Repositories')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {source.repositories && source.repositories.length > 0 ? (
                <p className="text-sm">
                  {t('{n} repositories', { n: source.repositories.length })}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">{t('No repositories')}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Entity Managers */}
        <NotesManager notes={source.note_list?.map((ref) => ref.ref) || []} readOnly />
        <MediaManager media={source.media_list?.map((ref) => ref.ref) || []} readOnly />
        <TagsManager tags={source.tags || []} readOnly />
      </div>
    </div>
  )
}
