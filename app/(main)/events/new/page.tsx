'use client'

import * as React from 'react'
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
import {
  FuzzyDateField,
  emptyFuzzyDate,
  fuzzyDateToGramps,
  type FuzzyDateValue,
} from '@/components/forms/fuzzy-date-field'
import { useCreateEvent } from '@/hooks/use-events'
import { EVENT_TYPES } from '@/lib/api/events'
import { createdHandle } from '@/lib/api/gramps-write'
import { lunarStatedDate } from '@/lib/dates/fuzzy-date'
import { lunarDateAttribute } from '@/lib/dates/lunar-attribute'
import { t } from '@/lib/i18n'

const newEventSchema = z.object({
  type: z.string().min(1, 'Event type is required'),
  description: z.string().optional(),
})

type NewEventFormData = z.infer<typeof newEventSchema>

export default function NewEventPage() {
  const router = useRouter()
  const createEventMutation = useCreateEvent()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<NewEventFormData>({
    resolver: zodResolver(newEventSchema),
    defaultValues: {
      type: 'Birth',
    },
  })

  const eventType = watch('type')
  const [date, setDate] = React.useState<FuzzyDateValue>(emptyFuzzyDate)

  const onSubmit = async (data: NewEventFormData) => {
    const stated = lunarStatedDate(date)
    const result = await createEventMutation.mutateAsync({
      type: data.type,
      description: data.description,
      // The fuzzy field speaks both calendars and writes the correct
      // day-first dateval; the hand-rolled object here used to be reversed.
      date: fuzzyDateToGramps(date) ?? undefined,
      // A lunar entry keeps the family's exact statement on the event.
      ...(stated ? { attribute_list: [lunarDateAttribute(stated)] } : {}),
    })

    if ('data' in result && result.data) {
      // A create answers with the committed transaction, not the new
      // object — see `createdHandle`.
      const handle = createdHandle(result.data)
      router.push(handle ? `/events/${handle}` : '/events')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/events">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Events')}
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{t('Add New Event')}</h1>
        <p className="text-muted-foreground">{t('Create a new event in your family tree')}</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Event Information')}</CardTitle>
            <CardDescription>
              {t('Enter the details for this event. You can add more information later.')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Event Type */}
            <div className="space-y-2">
              <Label htmlFor="type">
                {t('Event Type')} <span className="text-destructive">*</span>
              </Label>
              <Select value={eventType} onValueChange={(value) => setValue('type', value)}>
                <SelectTrigger id="type">
                  <SelectValue placeholder={t('Select event type')} />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.type && <p className="text-sm text-destructive">{t(errors.type.message ?? '')}</p>}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">{t('Description')}</Label>
              <Input
                id="description"
                placeholder={t('Brief description of the event')}
                {...register('description')}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{t(errors.description.message ?? '')}</p>
              )}
            </div>

            {/* Date — solar or lunar (âm lịch), fuzzy parts allowed */}
            <div className="space-y-2">
              <Label>{t('Date')}</Label>
              <FuzzyDateField
                idPrefix="new-event"
                value={date}
                onChange={setDate}
                disabled={isSubmitting}
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" asChild>
                <Link href="/events">{t('Cancel')}</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t('Creating...') : t('Create Event')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
