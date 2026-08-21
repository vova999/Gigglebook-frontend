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
  type FuzzyDateValue,
} from '@/components/forms/fuzzy-date-field'
import { PlaceField } from '@/components/forms/place-field'
import { placeTitle } from '@/lib/api/places'
import { usePlaces } from '@/hooks/use-places'
import { useUpdatePerson } from '@/hooks/use-people'
import { vitalEventHandle, type VitalKind } from '@/lib/people/edit-events'
import { fetchEvent, saveVitalEvent } from '@/lib/api/vital-events'
import type { PlaceValue } from '@/lib/api/person-create'
import { ObservanceToggle } from '@/components/forms/observance-toggle'
import { lunarStatedDate } from '@/lib/dates/fuzzy-date'
import { eventDateSeed } from '@/lib/dates/lunar-attribute'
import { observanceOf, type Observance } from '@/lib/dates/remembrance'
import { lunarMismatchHint } from '@/lib/dates/lunar'
import type { LunarDate } from '@/lib/home/amlich'
import { EditSection } from './section'
import type { Person } from '@/types/models'
import { t } from '@/lib/i18n'

interface VitalFields {
  date: FuzzyDateValue
  place: PlaceValue | undefined
  /** The recorded date, when it's a shape the field must not overwrite. */
  complexDate: string | null
  /** A stored lunar date that no longer matches the solar record. */
  conflict: LunarDate | null
  /** Which calendar the anniversary follows (death only; lunar is default). */
  observance: Observance
}

const emptyFields: VitalFields = {
  date: emptyFuzzyDate,
  place: undefined,
  complexDate: null,
  conflict: null,
  observance: 'lunar',
}

/** Loads one vital event and keeps form state seeded from it until the user types. */
function useVitalFields(person: Person, which: VitalKind, dirty: boolean) {
  const handle = vitalEventHandle(person, which)
  // No `= []` default: the place list is undefined until it lands, and a
  // default would mint a NEW array every render. That array is a dependency of
  // the seeding effect below, which sets state with a fresh object — so the
  // effect would re-run, re-render, mint another array, forever. React kills
  // that at 50 deep with "Maximum update depth exceeded" (#185). undefined and
  // the query's array are both stable references; a literal is not.
  const { data: places } = usePlaces()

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
    const seed = eventDateSeed(event)
    const from = seed.from
    const recordedPlace = typeof event.place === 'string' ? event.place : ''
    // Until the list lands the raw handle stands in for the label; the effect
    // below fills in the real name once it does.
    const known = recordedPlace
      ? places?.find((place) => place.handle === recordedPlace)
      : undefined
    setFields({
      date: from.kind === 'simple' ? from.value : emptyFuzzyDate,
      complexDate: from.kind === 'complex' ? from.display : null,
      conflict: seed.conflict,
      observance: observanceOf(event.attribute_list),
      place: recordedPlace
        ? { kind: 'existing', handle: recordedPlace, label: known ? placeTitle(known) : recordedPlace }
        : undefined,
    })
  }, [eventQuery.data, places, dirty])

  // Naming the place someone is already looking at is not an edit, so it must
  // not be gated on `dirty` the way seeding is. The fields go live as soon as
  // the EVENT loads, so anyone who types before the (separate, often slower)
  // places list arrives used to freeze the seeding effect for good and stare
  // at a 27-character handle where the place name belongs, until they saved.
  // Only the label is touched here — the handle is what gets written either
  // way, so this is a display repair and can never alter what is saved.
  React.useEffect(() => {
    if (!places) return
    setFields((current) => {
      const place = current.place
      if (!place || place.kind !== 'existing' || place.label !== place.handle) return current
      const known = places.find((candidate) => candidate.handle === place.handle)
      if (!known) return current
      return { ...current, place: { ...place, label: placeTitle(known) } }
    })
  }, [places])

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
  pendingNew,
}: {
  which: VitalKind
  fields: VitalFields
  onChange: (fields: VitalFields) => void
  disabled: boolean
  /** New-place names typed in the OTHER vital's field, offered for reuse. */
  pendingNew?: string[]
}) {
  return (
    <div className="space-y-3">
      {fields.complexDate ? (
        <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {t(
            'Recorded as “{date}” — a date shape this form can\'t edit without flattening it. Change it in Gramps desktop; the place below is still editable.',
            { date: fields.complexDate }
          )}
        </p>
      ) : (
        <>
          <FuzzyDateField
            idPrefix={`edit-${which}`}
            value={fields.date}
            onChange={(date) => onChange({ ...fields, date })}
            disabled={disabled}
          />
          {fields.conflict && (
            <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              {lunarMismatchHint(fields.conflict)}
            </p>
          )}
        </>
      )}
      {which === 'death' && (
        // Which calendar the anniversary follows — a property of the person,
        // independent of how the date was typed (and of its shape, so it
        // stays editable beside a complex date, just like the place).
        <ObservanceToggle
          value={fields.observance}
          onChange={(observance) => onChange({ ...fields, observance })}
          disabled={disabled}
        />
      )}
      <PlaceField
        value={fields.place}
        onChange={(place) => onChange({ ...fields, place })}
        disabled={disabled}
        placeholder={which === 'birth' ? t('Where were they born?') : t('Where did they pass away?')}
        pendingNew={pendingNew}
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

  /**
   * What this vital's save should write: complex dates are left alone. The
   * stated lunar attribute follows the entry mode — a lunar entry writes it,
   * a solar entry removes it, EXCEPT when the stored statement already
   * disagrees with the solar record (`conflict`): then an edit that stays in
   * solar mode leaves the family's statement untouched rather than silently
   * deleting it.
   */
  const editsOf = (fields: VitalFields, which: VitalKind) => {
    // Only the death event carries an observance; birth leaves it alone.
    const observance = which === 'death' ? { observance: fields.observance } : {}
    if (fields.complexDate) return { date: undefined, place: fields.place ?? null, ...observance }
    const stated = lunarStatedDate(fields.date)
    return {
      date: fuzzyDateToGramps(fields.date) ?? null,
      lunar: stated ?? (fields.conflict ? undefined : null),
      place: fields.place ?? null,
      ...observance,
    }
  }

  const save = async () => {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      let current = person
      let personChanged = false

      // One map across both saves — birth and death naming the same
      // brand-new place must land as one Place row, not two.
      const newPlaces = new Map<string, string>()
      const results = [
        await saveVitalEvent({
          person: current,
          which: 'birth',
          newPlaces,
          ...editsOf(birth.fields, 'birth'),
        }),
      ]
      if (results[0]?.kind === 'event-created') {
        current = results[0].person
        personChanged = true
      }
      if (deceased) {
        const result = await saveVitalEvent({
          person: current,
          which: 'death',
          newPlaces,
          ...editsOf(death.fields, 'death'),
        })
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
        toast.success(t('Life events saved'))
      }
      queryClient.invalidateQueries({ queryKey: ['event'] })
      // The profile page reads vital events through useEvent (['events', h]).
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['places'] })
      setDirty(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not save the life events.'))
    } finally {
      setSaving(false)
    }
  }

  const busy = saving || updatePerson.isPending
  const notReady = birth.loading || (deceased && death.loading) || birth.failed || death.failed

  return (
    <EditSection title={t('Life events')} description={t('Birth and passing — a year is enough.')}>
      <div className="space-y-2">
        <Label>{t('Birth')}</Label>
        <VitalFieldsRow
          which="birth"
          fields={birth.fields}
          onChange={touch(birth.setFields)}
          disabled={busy || birth.loading}
          pendingNew={
            deceased && death.fields.place?.kind === 'new'
              ? [death.fields.place.name]
              : undefined
          }
        />
      </div>

      <div className="space-y-3 border-t pt-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={deceased}
            onCheckedChange={touch((checked) => setDeceased(checked === true))}
            disabled={busy || hasDeathEvent}
          />
          {t('They have passed away')}
        </label>
        {deceased && (
          <div className="pl-6">
            <VitalFieldsRow
              which="death"
              fields={death.fields}
              onChange={touch(death.setFields)}
              disabled={busy || death.loading}
              pendingNew={
                birth.fields.place?.kind === 'new' ? [birth.fields.place.name] : undefined
              }
            />
          </div>
        )}
      </div>

      {(birth.failed || death.failed) && (
        <p className="flex items-start gap-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {t('Could not load the recorded event — saving is disabled so nothing gets overwritten.')}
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
          {busy ? t('Saving…') : t('Save life events')}
        </Button>
      </div>
    </EditSection>
  )
}
