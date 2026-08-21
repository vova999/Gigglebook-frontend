'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { usePlace, useUpdatePlace } from '@/hooks/use-places'
// aliased: this file already has a local `placeType` for the watched form field
import {
  placeNameValue,
  placeType as readPlaceType,
  placeTypeOptions,
  placeUpdatePayload,
  withPlaceName,
} from '@/lib/api/places'
import type { Place } from '@/types/models'
import { t } from '@/lib/i18n'

const editPlaceSchema = z.object({
  // Not required. Gramps allows a place with no PlaceName — imported trees are
  // full of them, carrying only a formatted `title` — and demanding one here
  // would mean nobody could fix such a place's coordinates without also
  // inventing a name for it, which is the data the form must not fabricate.
  name: z.string(),
  type: z.string().optional(),
  code: z.string().optional(),
  lat: z.string().optional(),
  long: z.string().optional(),
})

type EditPlaceFormData = z.infer<typeof editPlaceSchema>

interface EditPlacePageProps {
  params: Promise<{ handle: string }>
}

export default function EditPlacePage({ params }: EditPlacePageProps) {
  const { handle } = use(params)
  const { data: place, isLoading } = usePlace(handle)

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

  // The form is a separate component so it MOUNTS with the place already in
  // hand. Seeding an already-mounted form from an async query is what broke
  // the type: `reset()`/`values` arriving after mount updated the
  // uncontrolled inputs through their refs but left the controlled Select's
  // registered value at the empty default, so the trigger read "Select place
  // type" for a place that HAS a type — and saving any other field then wrote
  // that empty string back and erased it. With the data present at mount,
  // `defaultValues` is simply correct and there is no reset to race.
  return <EditPlaceForm place={place} handle={handle} />
}

function EditPlaceForm({ place, handle }: { place: Place; handle: string }) {
  const router = useRouter()
  const updatePlaceMutation = useUpdatePlace()

  // Seeded from what is actually RECORDED, not from what the place page
  // displays. `placeLabel` falls through to `title` and then `gramps_id`, and
  // "City" is a guess — seeding the form with either means an unrelated edit
  // (a coordinate fix, say) silently writes an invented name or type as the
  // real one. A place with no name shows an empty field instead, so naming it
  // is a decision someone made rather than one this form made.
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EditPlaceFormData>({
    resolver: zodResolver(editPlaceSchema),
    defaultValues: {
      name: placeNameValue(place),
      type: readPlaceType(place),
      code: place.code || '',
      lat: place.lat || '',
      long: place.long || '',
    },
  })

  const onSubmit = async (data: EditPlaceFormData) => {
    // PUT replaces the object, so send the whole place with these fields
    // merged in — see `placeUpdatePayload`.
    const result = await updatePlaceMutation.mutateAsync({
      handle,
      data: placeUpdatePayload(place, {
        name: withPlaceName(place, data.name),
        place_type: data.type ?? '',
        code: data.code ?? '',
        lat: data.lat ?? '',
        long: data.long ?? '',
      }),
    })

    if ('data' in result) {
      router.push(`/places/${handle}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/places/${handle}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Place')}
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{t('Edit Place')}</h1>
        <p className="text-muted-foreground">{t('Update place information')}</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Place Information')}</CardTitle>
            <CardDescription>{t('Update the details for this place.')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">{t('Place Name')}</Label>
              <Input id="name" placeholder={t('e.g., New York, USA')} {...register('name')} />
              {errors.name && <p className="text-sm text-destructive">{t(errors.name.message ?? '')}</p>}
              {!placeNameValue(place) && (
                <p className="text-xs text-muted-foreground">
                  {place.title
                    ? t(
                        'This place has no name recorded — it shows as “{title}”, its full title. Naming it here records one; leaving it empty changes nothing.',
                        { title: place.title }
                      )
                    : t('This place has no name recorded. Naming it here records one; leaving it empty changes nothing.')}
                </p>
              )}
            </div>

            {/* Type */}
            <div className="space-y-2">
              <Label htmlFor="type">{t('Place Type')}</Label>
              {/* `Controller`, not `watch` + `setValue`: the fields around this
                  one are uncontrolled, so `reset()` writes their DOM value
                  through a ref and they repopulate without a re-render. A
                  controlled Select gets nothing from that — `watch('type')`
                  went on reporting the empty default, the trigger sat on
                  "Select place type" for a place that HAS a type, and saving
                  any other field wrote that empty string back, erasing it. */}
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value ?? ''} onValueChange={field.onChange}>
                    <SelectTrigger id="type">
                      <SelectValue placeholder={t('Select place type')} />
                    </SelectTrigger>
                    <SelectContent>
                      {placeTypeOptions(readPlaceType(place)).map((type) => (
                        <SelectItem key={type} value={type}>
                          {t(type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* Code */}
            <div className="space-y-2">
              <Label htmlFor="code">{t('Code (optional)')}</Label>
              <Input id="code" placeholder={t('e.g., ZIP code, postal code')} {...register('code')} />
              <p className="text-xs text-muted-foreground">
                {t('Optional identifier like postal code or area code')}
              </p>
            </div>

            {/* Coordinates */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="lat">{t('Latitude')}</Label>
                <Input
                  id="lat"
                  type="number"
                  step="any"
                  placeholder={t('e.g., 40.7128')}
                  {...register('lat')}
                />
                <p className="text-xs text-muted-foreground">
                  {t('Decimal degrees format, between -90 and 90')}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="long">{t('Longitude')}</Label>
                <Input
                  id="long"
                  type="number"
                  step="any"
                  placeholder={t('e.g., -74.0060')}
                  {...register('long')}
                />
                <p className="text-xs text-muted-foreground">
                  {t('Decimal degrees format, between -180 and 180')}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" asChild>
                <Link href={`/places/${handle}`}>{t('Cancel')}</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t('Updating...') : t('Update Place')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
