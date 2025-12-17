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
          <p className="text-muted-foreground">Loading source...</p>
        </div>
      </div>
    )
  }

  if (!source) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">Source not found</h2>
          <p className="mb-4 text-muted-foreground">The source you're looking for doesn't exist.</p>
          <Button asChild>
            <Link href="/sources">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Sources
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
                Back
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            {source.title || 'Untitled Source'}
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
                Edit
              </Link>
            </Button>
          )}
          {canEdit && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Source?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete this source. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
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
                Source Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {source.title && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Title</dt>
                  <dd className="text-base">{source.title}</dd>
                </div>
              )}
              {source.author && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Author</dt>
                  <dd className="text-base">{source.author}</dd>
                </div>
              )}
              {source.pubinfo && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Publication Info</dt>
                  <dd className="text-base">{source.pubinfo}</dd>
                </div>
              )}
              {source.abbrev && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Abbreviation</dt>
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
                Repositories
              </CardTitle>
            </CardHeader>
            <CardContent>
              {source.repositories && source.repositories.length > 0 ? (
                <p className="text-sm">{source.repositories.length} repositories</p>
              ) : (
                <p className="text-sm text-muted-foreground">No repositories</p>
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
