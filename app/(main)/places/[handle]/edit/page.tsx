'use client'

import { use, useEffect } from 'react'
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
import { usePlace, useUpdatePlace } from '@/hooks/use-places'
import { PLACE_TYPES } from '@/lib/api/places'

const editPlaceSchema = z.object({
  name: z.string().min(1, 'Place name is required'),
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
  const router = useRouter()
  const { data: place, isLoading } = usePlace(handle)
  const updatePlaceMutation = useUpdatePlace()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditPlaceFormData>({
    resolver: zodResolver(editPlaceSchema),
    defaultValues: {
      type: 'City',
    },
  })

  const placeType = watch('type')

  // Pre-populate form when place loads
  useEffect(() => {
    if (place) {
      reset({
        name: place.name || '',
        type: place.type || 'City',
        code: place.code || '',
        lat: place.lat || '',
        long: place.long || '',
      })
    }
  }, [place, reset])

  const onSubmit = async (data: EditPlaceFormData) => {
    const result = await updatePlaceMutation.mutateAsync({
      handle,
      data: {
        name: data.name,
        type: data.type,
        code: data.code,
        lat: data.lat,
        long: data.long,
      },
    })

    if ('data' in result) {
      router.push(`/places/${handle}`)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading place...</p>
        </div>
      </div>
    )
  }

  if (!place) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">Place not found</h2>
          <p className="mb-4 text-muted-foreground">The place you're looking for doesn't exist.</p>
          <Button asChild>
            <Link href="/places">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Places
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/places/${handle}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Place
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Edit Place</h1>
        <p className="text-muted-foreground">Update place information</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Place Information</CardTitle>
            <CardDescription>Update the details for this place.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Place Name <span className="text-destructive">*</span>
              </Label>
              <Input id="name" placeholder="e.g., New York, USA" {...register('name')} />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>

            {/* Type */}
            <div className="space-y-2">
              <Label htmlFor="type">Place Type</Label>
              <Select value={placeType} onValueChange={(value) => setValue('type', value)}>
                <SelectTrigger id="type">
                  <SelectValue placeholder="Select place type" />
                </SelectTrigger>
                <SelectContent>
                  {PLACE_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Code */}
            <div className="space-y-2">
              <Label htmlFor="code">Code (optional)</Label>
              <Input id="code" placeholder="e.g., ZIP code, postal code" {...register('code')} />
              <p className="text-xs text-muted-foreground">
                Optional identifier like postal code or area code
              </p>
            </div>

            {/* Coordinates */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="lat">Latitude</Label>
                <Input
                  id="lat"
                  type="number"
                  step="any"
                  placeholder="e.g., 40.7128"
                  {...register('lat')}
                />
                <p className="text-xs text-muted-foreground">
                  Decimal degrees format, between -90 and 90
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="long">Longitude</Label>
                <Input
                  id="long"
                  type="number"
                  step="any"
                  placeholder="e.g., -74.0060"
                  {...register('long')}
                />
                <p className="text-xs text-muted-foreground">
                  Decimal degrees format, between -180 and 180
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" asChild>
                <Link href={`/places/${handle}`}>Cancel</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Place'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
