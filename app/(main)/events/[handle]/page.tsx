'use client'

import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft, Edit, Trash2, Calendar, MapPin, FileText } from 'lucide-react'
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
import { useEvent, useDeleteEvent } from '@/hooks/use-events'
import { formatEventDate, getEventTypeInfo } from '@/lib/api/events'
import { lunarLabel, lunarMismatchHint } from '@/lib/dates/lunar'
import { lunarReadingOf } from '@/lib/dates/lunar-attribute'
import { useRouter } from 'next/navigation'
import { CitationsManager } from '@/components/entity/citations-manager'
import { NotesManager } from '@/components/entity/notes-manager'
import { MediaManager } from '@/components/entity/media-manager'
import { TagsManager } from '@/components/entity/tags-manager'
import { t } from '@/lib/i18n'

interface EventPageProps {
  params: Promise<{ handle: string }>
}

export default function EventPage({ params }: EventPageProps) {
  const { handle } = use(params)
  const router = useRouter()
  const canEdit = usePermission('canEdit')

  const { data: event, isLoading } = useEvent(handle)
  const deleteEventMutation = useDeleteEvent()

  const handleDelete = async () => {
    const result = await deleteEventMutation.mutateAsync(handle)
    if ('data' in result || !('error' in result)) {
      router.push('/events')
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{t('Loading event...')}</p>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Event not found')}</h2>
          <p className="mb-4 text-muted-foreground">{t("The event you're looking for doesn't exist.")}</p>
          <Button asChild>
            <Link href="/events">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Events')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const { label: typeLabel, icon: typeIcon } = getEventTypeInfo(event.type)
  // The stated lunar date when one is stored, the derived reading otherwise.
  const lunarReading = lunarReadingOf(event)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/events">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            {event.description || t('{type} Event', { type: typeLabel })}
          </h1>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {event.gramps_id}
            </Badge>
            <Badge>
              <span className="mr-1">{typeIcon}</span>
              {typeLabel}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <Button asChild>
              <Link href={`/events/${handle}/edit`}>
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
                  <AlertDialogTitle>{t('Delete Event?')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('This will permanently delete this event. This action cannot be undone.')}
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
          {/* Event Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {t('Event Details')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Type')}</dt>
                <dd className="text-base">{typeLabel}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Date')}</dt>
                <dd className="text-base">{formatEventDate(event)}</dd>
                {lunarReading && (
                  <dd className="text-sm text-muted-foreground">
                    {lunarLabel(lunarReading.lunar)}
                  </dd>
                )}
                {lunarReading?.mismatch && (
                  <dd className="mt-1 text-xs text-muted-foreground">
                    {lunarMismatchHint(lunarReading.lunar)}
                  </dd>
                )}
              </div>
              {event.description && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">{t('Description')}</dt>
                  <dd className="text-base">{event.description}</dd>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Place */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                {t('Place')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {event.place ? (
                <div>
                  <Link
                    href={`/places/${event.place}`}
                    className="text-sm text-primary hover:underline"
                  >
                    {t('View place details')}
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{t('No place recorded')}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Entity Managers */}
        <CitationsManager
          citations={event.citation_list?.map((ref) => ref.ref) || []}
          readOnly
        />
        <NotesManager notes={event.note_list?.map((ref) => ref.ref) || []} readOnly />
        <MediaManager media={event.media_list?.map((ref) => ref.ref) || []} readOnly />
        <TagsManager tags={event.tags || []} readOnly />
      </div>
    </div>
  )
}
