'use client'

import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft, Edit, Trash2, Quote, FileText, Image as ImageIcon, Book } from 'lucide-react'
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
import { useCitation, useDeleteCitation } from '@/hooks/use-citations'
import { useSource } from '@/hooks/use-sources'
import { useRouter } from 'next/navigation'
import { formatGrampsDate } from '@/components/forms/date-picker'
import { NotesManager } from '@/components/entity/notes-manager'
import { MediaManager } from '@/components/entity/media-manager'
import { TagsManager } from '@/components/entity/tags-manager'
import { t } from '@/lib/i18n'

interface CitationPageProps {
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

export default function CitationPage({ params }: CitationPageProps) {
  const { handle } = use(params)
  const router = useRouter()
  const canEdit = usePermission('canEdit')

  const { data: citation, isLoading } = useCitation(handle)
  const { data: source } = useSource(citation?.source_handle || '', {
    enabled: !!citation?.source_handle,
  })
  const deleteCitationMutation = useDeleteCitation()

  const handleDelete = async () => {
    const result = await deleteCitationMutation.mutateAsync(handle)
    if ('data' in result || !('error' in result)) {
      router.push('/citations')
    }
  }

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
          <p className="mb-4 text-muted-foreground">{t("The citation you're looking for doesn't exist.")}</p>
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

  const confidenceLabel = t(CONFIDENCE_LABELS[citation.confidence ?? 2] || 'Normal')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/citations">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back')}
              </Link>
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <Quote className="h-8 w-8 text-muted-foreground" />
            <h1 className="text-3xl font-bold tracking-tight">{t('Citation')}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {citation.gramps_id}
            </Badge>
            <Badge>{confidenceLabel}</Badge>
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <Button asChild>
              <Link href={`/citations/${handle}/edit`}>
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
                  <AlertDialogTitle>{t('Delete Citation?')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('This will permanently delete this citation. This action cannot be undone.')}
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

      {/* Citation and Source Details */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Citation Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Quote className="h-5 w-5" />
              {t('Citation Information')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {citation.page && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Page / Location')}</dt>
                <dd className="text-base">{citation.page}</dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-medium text-muted-foreground">{t('Confidence')}</dt>
              <dd className="text-base">{confidenceLabel}</dd>
            </div>
            {citation.date && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Date')}</dt>
                <dd className="text-base">{formatGrampsDate(citation.date)}</dd>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Source */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Book className="h-5 w-5" />
              {t('Source')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {source ? (
              <div className="space-y-2">
                <Link
                  href={`/sources/${source.handle}`}
                  className="text-lg font-medium text-primary hover:underline"
                >
                  {source.title || t('Untitled Source')}
                </Link>
                {source.author && (
                  <p className="text-sm text-muted-foreground">
                    {t('by {author}', { author: source.author })}
                  </p>
                )}
                {source.pubinfo && (
                  <p className="text-sm text-muted-foreground">{source.pubinfo}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t('Loading source...')}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Entity Managers */}
      <NotesManager notes={citation.note_list?.map((ref) => ref.ref) || []} readOnly />

      <MediaManager media={citation.media_list?.map((ref) => ref.ref) || []} readOnly />

      <TagsManager tags={citation.tags || []} readOnly />
    </div>
  )
}
