'use client'

import { use, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Info } from 'lucide-react'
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
import { grampsUpdatePayload } from '@/lib/api/gramps-write'
import {
  FuzzyDateField,
  emptyFuzzyDate,
  fuzzyDateToGramps,
  type FuzzyDateValue,
} from '@/components/forms/fuzzy-date-field'
import { ObservanceToggle } from '@/components/forms/observance-toggle'
import { lunarStatedDate } from '@/lib/dates/fuzzy-date'
import { eventDateSeed, upsertLunarAttribute } from '@/lib/dates/lunar-attribute'
import {
  observanceOf,
  upsertObservanceAttribute,
  type Observance,
} from '@/lib/dates/remembrance'
import { lunarMismatchHint } from '@/lib/dates/lunar'
import type { Event } from '@/types/models'
import { t } from '@/lib/i18n'

const editEventSchema = z.object({
  type: z.string().min(1, 'Event type is required'),
  description: z.string().optional(),
})

type EditEventFormData = z.infer<typeof editEventSchema>

interface EditEventPageProps {
  params: Promise<{ handle: string }>
}

/** The types to offer, keeping a custom one an imported tree may carry. */
function eventTypeOptions(current?: string): string[] {
  const types: string[] = [...EVENT_TYPES]
  if (current && !types.includes(current)) return [current, ...types]
  return types
}

export default function EditEventPage({ params }: EditEventPageProps) {
  const { handle } = use(params)
  const { data: event, isLoading } = useEvent(handle)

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

  // The form is a separate component so it MOUNTS with the event already in
  // hand. Seeding an already-mounted form from an async query updated the
  // uncontrolled inputs through their refs but left the controlled type
  // Select registered at its default — which here was the literal "Birth",
  // so every saved event was relabelled a birth.
  return <EditEventForm event={event} handle={handle} />
}

function EditEventForm({ event, handle }: { event: Event; handle: string }) {
  const router = useRouter()
  const updateEventMutation = useUpdateEvent()

  // A stored lunar statement that still matches the solar record seeds the
  // field in lunar mode with the family's own digits; one that no longer
  // matches seeds solar and is reported as a conflict.
  const seed = eventDateSeed(event)
  const recorded = seed.from
  const conflict = seed.conflict
  const [date, setDate] = useState<FuzzyDateValue>(
    recorded.kind === 'simple' ? recorded.value : emptyFuzzyDate
  )
  // Ranges, spans and other calendars are shown rather than flattened into
  // something poorer — the same bargain the person editor strikes.
  const complexDate = recorded.kind === 'complex' ? recorded.display : null
  // Which calendar the anniversary follows — death events only.
  const [observance, setObservance] = useState<Observance>(observanceOf(event.attribute_list))

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EditEventFormData>({
    resolver: zodResolver(editEventSchema),
    defaultValues: {
      type: event.type ?? '',
      description: event.description || '',
    },
  })

  const onSubmit = async (data: EditEventFormData) => {
    // PUT replaces the object, so the whole event goes back with these fields
    // merged in — a partial body 400s and would drop the event's place,
    // citations, notes and media besides.
    const stated = complexDate ? null : lunarStatedDate(date)
    // A lunar entry writes the family's statement; a solar entry removes
    // it — unless the stored statement already disagrees with the solar
    // record, in which case an edit that stays solar leaves it alone.
    const keepLunar = Boolean(complexDate) || (!stated && Boolean(conflict))
    const withLunar = keepLunar
      ? event.attribute_list
      : upsertLunarAttribute(event.attribute_list, stated)
    // The observance rides on top: a death event writes the toggle's choice
    // (lunar = attribute removed); any other type leaves attributes alone.
    const attributeEdit =
      data.type === 'Death'
        ? {
            attribute_list: upsertObservanceAttribute(
              withLunar,
              observance
            ) as Event['attribute_list'],
          }
        : keepLunar
          ? {}
          : { attribute_list: withLunar as Event['attribute_list'] }
    const result = await updateEventMutation.mutateAsync({
      handle,
      data: grampsUpdatePayload(event, 'Event', {
        type: data.type,
        description: data.description ?? '',
        // A date shape the field cannot hold is left exactly as recorded.
        ...(complexDate ? {} : { date: fuzzyDateToGramps(date) ?? undefined }),
        ...attributeEdit,
      }),
    })

    if ('data' in result) {
      router.push(`/events/${handle}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/events/${handle}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Event')}
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{t('Edit Event')}</h1>
        <p className="text-muted-foreground">{t('Update event information')}</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Event Information')}</CardTitle>
            <CardDescription>{t('Update the details for this event.')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Event Type */}
            <div className="space-y-2">
              <Label htmlFor="type">
                {t('Event Type')} <span className="text-destructive">*</span>
              </Label>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value ?? ''} onValueChange={field.onChange}>
                    <SelectTrigger id="type">
                      <SelectValue placeholder={t('Select event type')} />
                    </SelectTrigger>
                    <SelectContent>
                      {eventTypeOptions(event.type).map((type) => (
                        <SelectItem key={type} value={type}>
                          {t(type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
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

            {/* Date */}
            <div className="space-y-2">
              <Label>{t('Date')}</Label>
              {complexDate ? (
                <p className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {t(
                      'Recorded as “{date}”. This form cannot hold ranges, spans or other calendars, so the date is left as it is.',
                      { date: complexDate }
                    )}
                  </span>
                </p>
              ) : (
                // A year-first fuzzy field, not a calendar picker: family
                // memory is "1952" or "about 1940" far more often than a
                // clickable day. The picker this replaces also had the wire
                // format backwards — Gramps writes `dateval` as
                // [day, month, year] — so it read every date into an invalid
                // string and would have saved the day as the year.
                <>
                  <FuzzyDateField value={date} onChange={setDate} idPrefix="event-date" />
                  {conflict && (
                    <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      {lunarMismatchHint(conflict)}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Anniversary calendar — deaths only, editable even beside a
                complex date, just like the type and description. */}
            {watch('type') === 'Death' && (
              <ObservanceToggle value={observance} onChange={setObservance} />
            )}

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" asChild>
                <Link href={`/events/${handle}`}>{t('Cancel')}</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t('Updating...') : t('Update Event')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
