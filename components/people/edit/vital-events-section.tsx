'use client'

/**
 * Birth and death, editable after the fact.
 *
 * Each vital is an Event row the person points at through
 * `event_ref_list` + `birth_ref_index`/`death_ref_index`. Saving updates the
 * existing event in place, or creates one and rewrites the person to
 * reference it (see lib/api/vital-events.ts).
 *
 * Dates the fuzzy field can't hold — ranges, spans, other calendars — are
 * shown read-only rather than flattened; the place stays editable either way.
 */

import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Info, Loader2, Save, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  FuzzyDateField,
  emptyFuzzyDate,
  fuzzyDateToGramps,
  fuzzyDateFromGramps,
  type FuzzyDateValue,
} from '@/components/forms/fuzzy-date-field'
import { PlaceField, placeLabel } from '@/components/forms/place-field'
import { usePlaces } from '@/hooks/use-places'
import { useUpdatePerson } from '@/hooks/use-people'
import { vitalEventHandle, type VitalKind } from '@/lib/people/edit-events'
import { fetchEvent, saveVitalEvent } from '@/lib/api/vital-events'
import type { PlaceValue } from '@/lib/api/person-create'
import { EditSection } from './section'
import type { Person, Place } from '@/types/models'

interface VitalFields {
  date: FuzzyDateValue
  place: PlaceValue | undefined
  /** The recorded date, when it's a shape the field must not overwrite. */
  complexDate: string | null
}

const emptyFields: VitalFields = { date: emptyFuzzyDate, place: undefined, complexDate: null }

/** Loads one vital event and keeps form state seeded from it until the user types. */
function useVitalFields(person: Person, which: VitalKind, dirty: boolean) {
  const handle = vitalEventHandle(person, which)
  const { data: places = [] } = usePlaces()

  const eventQuery = useQuery({
    queryKey: ['event', handle],
    enabled: !!handle,
    queryFn: () => fetchEvent(handle as string),
  })

  const [fields, setFields] = React.useState<VitalFields>(emptyFields)

  React.useEffect(() => {
    if (dirty) return
    const event = eventQuery.data
    if (!event) {
      setFields(emptyFields)
      return
    }
    const from = fuzzyDateFromGramps(event.date)
    const recordedPlace = typeof event.place === 'string' ? event.place : ''
    const known = recordedPlace
      ? (places as Place[]).find((place) => place.handle === recordedPlace)
      : undefined
    setFields({
      date: from.kind === 'simple' ? from.value : emptyFuzzyDate,
      complexDate: from.kind === 'complex' ? from.display : null,
      place: recordedPlace
        ? { kind: 'existing', handle: recordedPlace, label: known ? placeLabel(known) : recordedPlace }
        : undefined,
    })
  }, [eventQuery.data, places, dirty])

  return {
    handle,
    fields,
    setFields,
    // An event we can't read yet must not be saved over with blanks.
    loading: !!handle && eventQuery.isLoading,
    failed: !!handle && !!eventQuery.error,
  }
}

function VitalFieldsRow({
  which,
  fields,
  onChange,
  disabled,
}: {
  which: VitalKind
  fields: VitalFields
  onChange: (fields: VitalFields) => void
  disabled: boolean
}) {
  return (
    <div className="space-y-3">
      {fields.complexDate ? (
        <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Recorded as “{fields.complexDate}” — a date shape this form can&apos;t edit without
          flattening it. Change it in Gramps desktop; the place below is still editable.
        </p>
      ) : (
        <FuzzyDateField
          idPrefix={`edit-${which}`}
          value={fields.date}
          onChange={(date) => onChange({ ...fields, date })}
          disabled={disabled}
        />
      )}
      <PlaceField
        value={fields.place}
        onChange={(place) => onChange({ ...fields, place })}
        disabled={disabled}
        placeholder={which === 'birth' ? 'Where were they born?' : 'Where did they pass away?'}
      />
    </div>
  )
}

export function VitalEventsSection({
  person,
  refreshing,
}: {
  person: Person
  refreshing?: boolean
}) {
  const queryClient = useQueryClient()
  const updatePerson = useUpdatePerson()
  const [dirty, setDirty] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const birth = useVitalFields(person, 'birth', dirty)
  const death = useVitalFields(person, 'death', dirty)

  const hasDeathEvent = !!death.handle
  const [deceased, setDeceased] = React.useState(hasDeathEvent)
  React.useEffect(() => {
    if (!dirty) setDeceased(hasDeathEvent)
  }, [hasDeathEvent, dirty])

  const touch = <T,>(set: (value: T) => void) => (value: T) => {
    setDirty(true)
    set(value)
  }

  /** What this vital's save should write: complex dates are left alone. */
  const editsOf = (fields: VitalFields) => ({
    date: fields.complexDate ? undefined : (fuzzyDateToGramps(fields.date) ?? null),
    place: fields.place ?? null,
  })

  const save = async () => {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      let current = person
      let personChanged = false

      const results = [await saveVitalEvent({ person: current, which: 'birth', ...editsOf(birth.fields) })]
      if (results[0]?.kind === 'event-created') {
        current = results[0].person
        personChanged = true
      }
      if (deceased) {
        const result = await saveVitalEvent({ person: current, which: 'death', ...editsOf(death.fields) })
        results.push(result)
        if (result.kind === 'event-created') {
          current = result.person
          personChanged = true
        }
      }

      if (personChanged) {
        // One person PUT covers both newly created events; toast comes from the hook.
        await updatePerson.mutateAsync({ handle: person.handle, data: current })
      } else if (results.some((result) => result.kind === 'event-updated')) {
        queryClient.invalidateQueries({ queryKey: ['people'] })
        queryClient.invalidateQueries({ queryKey: ['person', person.handle] })
        queryClient.invalidateQueries({ queryKey: ['person-ref'] })
        toast.success('Life events saved')
      }
      queryClient.invalidateQueries({ queryKey: ['event'] })
      queryClient.invalidateQueries({ queryKey: ['places'] })
      setDirty(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the life events.')
    } finally {
      setSaving(false)
    }
  }

  const busy = saving || updatePerson.isPending
  const notReady = birth.loading || (deceased && death.loading) || birth.failed || death.failed

  return (
    <EditSection title="Life events" description="Birth and passing — a year is enough.">
      <div className="space-y-2">
        <Label>Birth</Label>
        <VitalFieldsRow
          which="birth"
          fields={birth.fields}
          onChange={touch(birth.setFields)}
          disabled={busy || birth.loading}
        />
      </div>

      <div className="space-y-3 border-t pt-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={deceased}
            onCheckedChange={touch((checked) => setDeceased(checked === true))}
            disabled={busy || hasDeathEvent}
          />
          They have passed away
        </label>
        {deceased && (
          <div className="pl-6">
            <VitalFieldsRow
              which="death"
              fields={death.fields}
              onChange={touch(death.setFields)}
              disabled={busy || death.loading}
            />
          </div>
        )}
      </div>

      {(birth.failed || death.failed) && (
        <p className="flex items-start gap-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          Could not load the recorded event — saving is disabled so nothing gets overwritten.
        </p>
      )}
      {error && (
        <p className="flex items-start gap-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="flex justify-end border-t pt-4">
        <Button type="button" onClick={save} disabled={busy || refreshing || !dirty || notReady}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          {busy ? 'Saving…' : 'Save life events'}
        </Button>
      </div>
    </EditSection>
  )
}
