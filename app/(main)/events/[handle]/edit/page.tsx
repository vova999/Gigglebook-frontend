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
import { useEvent, useUpdateEvent } from '@/hooks/use-events'
import { EVENT_TYPES } from '@/lib/api/events'

const editEventSchema = z.object({
  type: z.string().min(1, 'Event type is required'),
  description: z.string().optional(),
  date: z.string().optional(),
})

type EditEventFormData = z.infer<typeof editEventSchema>

interface EditEventPageProps {
  params: Promise<{ handle: string }>
}

export default function EditEventPage({ params }: EditEventPageProps) {
  const { handle } = use(params)
  const router = useRouter()
  const { data: event, isLoading } = useEvent(handle)
  const updateEventMutation = useUpdateEvent()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditEventFormData>({
    resolver: zodResolver(editEventSchema),
    defaultValues: {
      type: 'Birth',
    },
  })

  const eventType = watch('type')

  // Pre-populate form when event loads
  useEffect(() => {
    if (event) {
      reset({
        type: event.type,
        description: event.description || '',
        date: event.date
          ? `${event.date.dateval[0]}-${String(event.date.dateval[1]).padStart(2, '0')}-${String(event.date.dateval[2]).padStart(2, '0')}`
          : '',
      })
    }
  }, [event, reset])

  const onSubmit = async (data: EditEventFormData) => {
    // Convert date string to Gramps Date object if provided
    let dateObj = undefined
    if (data.date) {
      const dateStr = new Date(data.date)
      dateObj = {
        _class: 'Date' as const,
        calendar: 0,
        modifier: 0,
        quality: 0,
        dateval: [dateStr.getFullYear(), dateStr.getMonth() + 1, dateStr.getDate(), 0],
        sortval: parseInt(data.date.replace(/-/g, '')),
        text: dateStr.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
      }
    }

    const result = await updateEventMutation.mutateAsync({
      handle,
      data: {
        type: data.type,
        description: data.description,
        date: dateObj,
      },
    })

    if ('data' in result) {
      router.push(`/events/${handle}`)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading event...</p>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">Event not found</h2>
          <p className="mb-4 text-muted-foreground">The event you're looking for doesn't exist.</p>
          <Button asChild>
            <Link href="/events">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Events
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
            <Link href={`/events/${handle}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Event
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Edit Event</h1>
        <p className="text-muted-foreground">Update event information</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Event Information</CardTitle>
            <CardDescription>Update the details for this event.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Event Type */}
            <div className="space-y-2">
              <Label htmlFor="type">
                Event Type <span className="text-destructive">*</span>
              </Label>
              <Select value={eventType} onValueChange={(value) => setValue('type', value)}>
                <SelectTrigger id="type">
                  <SelectValue placeholder="Select event type" />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="Brief description of the event"
                {...register('description')}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description.message}</p>
              )}
            </div>

            {/* Date */}
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...register('date')} />
              {errors.date && <p className="text-sm text-destructive">{errors.date.message}</p>}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" asChild>
                <Link href={`/events/${handle}`}>Cancel</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Event'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
