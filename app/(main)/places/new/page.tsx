'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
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
import { useCreatePlace } from '@/hooks/use-places'
import { PLACE_TYPES, toPlaceName } from '@/lib/api/places'
import { createdHandle } from '@/lib/api/gramps-write'
import { t } from '@/lib/i18n'

const newPlaceSchema = z.object({
  name: z.string().min(1, 'Place name is required'),
  type: z.string().optional(),
  code: z.string().optional(),
  lat: z.string().optional(),
  long: z.string().optional(),
})

type NewPlaceFormData = z.infer<typeof newPlaceSchema>

export default function NewPlacePage() {
  const router = useRouter()
  const createPlaceMutation = useCreatePlace()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<NewPlaceFormData>({
    resolver: zodResolver(newPlaceSchema),
    defaultValues: {
      type: 'City',
    },
  })

  const placeType = watch('type')

  const onSubmit = async (data: NewPlaceFormData) => {
    const result = await createPlaceMutation.mutateAsync({
      _class: 'Place',
      name: toPlaceName(data.name),
      place_type: data.type,
      code: data.code,
      lat: data.lat,
      long: data.long,
    })

    if ('data' in result && result.data) {
      // A create answers with the committed transaction, not the new
      // object — see `createdHandle`.
      const handle = createdHandle(result.data)
      router.push(handle ? `/places/${handle}` : '/places')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/places">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Places')}
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{t('Add New Place')}</h1>
        <p className="text-muted-foreground">{t('Create a new place in your family tree')}</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Place Information')}</CardTitle>
            <CardDescription>
              {t('Enter the details for this place. You can add more information later.')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                {t('Place Name')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder={t('e.g., New York, USA')}
                {...register('name')}
                autoFocus
              />
              {errors.name && <p className="text-sm text-destructive">{t(errors.name.message ?? '')}</p>}
            </div>

            {/* Type */}
            <div className="space-y-2">
              <Label htmlFor="type">{t('Place Type')}</Label>
              <Select value={placeType} onValueChange={(value) => setValue('type', value)}>
                <SelectTrigger id="type">
                  <SelectValue placeholder={t('Select place type')} />
                </SelectTrigger>
                <SelectContent>
                  {PLACE_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                <Link href="/places">{t('Cancel')}</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t('Creating...') : t('Create Place')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
