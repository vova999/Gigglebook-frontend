'use client'

import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft, Edit, Trash2, MapPin, FileText, Info } from 'lucide-react'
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
import { usePlace, useDeletePlace } from '@/hooks/use-places'
import {
  parseCoordinates,
  formatCoordinates,
  hasCoordinates,
  getPlaceTypeInfo,
  placeLabel,
  placeType,
} from '@/lib/api/places'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { CitationsManager } from '@/components/entity/citations-manager'
import { NotesManager } from '@/components/entity/notes-manager'
import { MediaManager } from '@/components/entity/media-manager'
import { TagsManager } from '@/components/entity/tags-manager'
import { URLsManager } from '@/components/entity/urls-manager'
import { t } from '@/lib/i18n'

// Dynamically import map component (client-side only)
const InteractiveMap = dynamic(
  () => import('@/components/maps/interactive-map').then((mod) => mod.InteractiveMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[300px] items-center justify-center rounded-lg bg-muted">
        <p className="text-sm text-muted-foreground">{t('Loading map...')}</p>
      </div>
    ),
  }
)

interface PlacePageProps {
  params: Promise<{ handle: string }>
}

export default function PlacePage({ params }: PlacePageProps) {
  const { handle } = use(params)
  const router = useRouter()
  const canEdit = usePermission('canEdit')

  const { data: place, isLoading } = usePlace(handle)
  const deletePlaceMutation = useDeletePlace()

  const handleDelete = async () => {
    const result = await deletePlaceMutation.mutateAsync(handle)
    if ('data' in result || !('error' in result)) {
      router.push('/places')
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">{t('Loading place...')}</p>
        </div>
      </div>
    )
  }

  if (!place) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Place not found')}</h2>
          <p className="mb-4 text-muted-foreground">{t("The place you're looking for doesn't exist.")}</p>
          <Button asChild>
            <Link href="/places">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Places')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const coordinates = parseCoordinates(place)
  const name = placeLabel(place)
  const type = placeType(place)
  const { label: typeLabel, icon: typeIcon } = type
    ? getPlaceTypeInfo(type)
    : { label: 'Unknown', icon: '📍' }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/places">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{name || t('Unnamed Place')}</h1>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {place.gramps_id}
            </Badge>
            {type && (
              <Badge>
                <span className="mr-1">{typeIcon}</span>
                {typeLabel}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <Button asChild>
              <Link href={`/places/${handle}/edit`}>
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
                  <AlertDialogTitle>{t('Delete Place?')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('This will permanently delete this place. This action cannot be undone.')}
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
          {/* Place Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5" />
                {t('Place Information')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Name')}</dt>
                <dd className="text-base">{name || t('Unnamed Place')}</dd>
              </div>
              {type && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">{t('Type')}</dt>
                  <dd className="text-base">{typeLabel}</dd>
                </div>
              )}
              {place.code && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">{t('Code')}</dt>
                  <dd className="text-base">{place.code}</dd>
                </div>
              )}
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Coordinates')}</dt>
                <dd className="text-base">{formatCoordinates(place)}</dd>
              </div>
            </CardContent>
          </Card>

          {/* Map */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                {t('Location')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {hasCoordinates(place) && coordinates ? (
                <div className="h-[300px] overflow-hidden rounded-lg">
                  <InteractiveMap
                    center={coordinates}
                    zoom={12}
                    places={[
                      {
                        id: place.handle,
                        name: name || 'Place',
                        lat: coordinates[1],
                        lng: coordinates[0],
                        handle: place.handle,
                      },
                    ]}
                  />
                </div>
              ) : (
                <div className="flex h-[300px] items-center justify-center rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground">{t('No coordinates available')}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>{t('Quick Actions')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild disabled={!hasCoordinates(place)}>
                <Link href={`/map?place=${handle}`}>
                  <MapPin className="mr-2 h-4 w-4" />
                  {t('View on Full Map')}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Entity Managers */}
        <CitationsManager
          citations={place.citation_list?.map((ref) => ref.ref) || []}
          readOnly
        />
        <NotesManager notes={place.note_list?.map((ref) => ref.ref) || []} readOnly />
        <MediaManager media={place.media_list?.map((ref) => ref.ref) || []} readOnly />
        <URLsManager urls={place.urls || []} readOnly />
        <TagsManager tags={place.tags || []} readOnly />
      </div>
    </div>
  )
}
