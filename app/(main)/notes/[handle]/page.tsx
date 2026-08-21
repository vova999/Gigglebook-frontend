'use client'

import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft, Edit, Trash2, FileText } from 'lucide-react'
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
import { useNote, useDeleteNote } from '@/hooks/use-notes'
import { getNoteIcon } from '@/lib/api/notes'
import { useRouter } from 'next/navigation'
import { getLocale, LOCALE_TAGS, t } from '@/lib/i18n'

interface NotePageProps {
  params: Promise<{ handle: string }>
}

export default function NotePage({ params }: NotePageProps) {
  const { handle } = use(params)
  const router = useRouter()
  const canEdit = usePermission('canEdit')

  const { data: note, isLoading } = useNote(handle)
  const deleteNoteMutation = useDeleteNote()

  const handleDelete = async () => {
    const result = await deleteNoteMutation.mutateAsync(handle)
    if ('data' in result || !('error' in result)) {
      router.push('/notes')
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{t('Loading note...')}</p>
        </div>
      </div>
    )
  }

  if (!note) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Note not found')}</h2>
          <p className="mb-4 text-muted-foreground">{t("The note you're looking for doesn't exist.")}</p>
          <Button asChild>
            <Link href="/notes">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Notes')}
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
              <Link href="/notes">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back')}
              </Link>
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-4xl">{getNoteIcon(note.type)}</span>
            <h1 className="text-3xl font-bold tracking-tight">{t('Note')}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {note.gramps_id}
            </Badge>
            {note.type && <Badge>{t(note.type)}</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <Button asChild>
              <Link href={`/notes/${handle}/edit`}>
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
                  <AlertDialogTitle>{t('Delete Note?')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('This will permanently delete this note. This action cannot be undone.')}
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
      <div className="grid gap-6">
        {/* Note Text */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {t('Note Text')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {note.text?.string ? (
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <pre className="whitespace-pre-wrap font-sans">{note.text.string}</pre>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t('No text content')}</p>
            )}
          </CardContent>
        </Card>

        {/* Note Details */}
        <Card>
          <CardHeader>
            <CardTitle>{t('Note Information')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {note.type && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Type')}</dt>
                <dd className="flex items-center gap-2 text-base">
                  {getNoteIcon(note.type)} {t(note.type)}
                </dd>
              </div>
            )}
            {note.change && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Last Modified')}</dt>
                <dd className="text-base">
                  {new Date(note.change * 1000).toLocaleString(LOCALE_TAGS[getLocale()], {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </dd>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
