'use client'

/**
 * Names, gender and privacy — the fields that live directly on the Person
 * row, saved together in one read-modify-write via `withEditedName`.
 */

import * as React from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { GenderSelector } from '@/components/forms/gender-selector'
import { UpdatePersonSchema } from '@/lib/schemas/person'
import { nameFields, withEditedName } from '@/lib/people/edit-name'
import { useUpdatePerson } from '@/hooks/use-people'
import { EditSection } from './section'
import type { Person } from '@/types/models'
import type { z } from 'zod'

type IdentityFormData = z.infer<typeof UpdatePersonSchema>

export function IdentitySection({
  person,
  refreshing,
}: {
  person: Person
  refreshing?: boolean
}) {
  const updatePerson = useUpdatePerson()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty },
    reset,
  } = useForm<IdentityFormData>({
    resolver: zodResolver(UpdatePersonSchema),
    defaultValues: nameFields(person),
  })

  // Track the record as other sections refresh it — but never over a form
  // someone is mid-edit in.
  React.useEffect(() => {
    if (!isDirty) reset(nameFields(person))
  }, [person, isDirty, reset])

  const onSubmit = async (data: IdentityFormData) => {
    try {
      // PUT replaces the record, so write the whole fetched object with only
      // the fields this section owns rewritten.
      await updatePerson.mutateAsync({ handle: person.handle, data: withEditedName(person, data) })
      reset(data)
    } catch (error) {
      // Error toast is handled by useUpdatePerson.
      console.error('Failed to update person:', error)
    }
  }

  const busy = updatePerson.isPending

  return (
    <EditSection title="Who they are" description="Names, gender and privacy.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="name_surname">
              Surname <span className="text-destructive">*</span>
            </Label>
            <Input id="name_surname" placeholder="Nguyễn" disabled={busy} {...register('name_surname')} />
            {errors.name_surname && (
              <p className="text-sm text-destructive">{errors.name_surname.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="name_given">
              Given name <span className="text-destructive">*</span>
            </Label>
            <Input id="name_given" placeholder="Ngọc Tú" disabled={busy} {...register('name_given')} />
            {errors.name_given && (
              <p className="text-sm text-destructive">{errors.name_given.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="name_nick">Nickname</Label>
            <Input id="name_nick" placeholder="Bé Tư" disabled={busy} {...register('name_nick')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="name_call">Called by</Label>
            <Input
              id="name_call"
              placeholder="If it differs from the given name"
              disabled={busy}
              {...register('name_call')}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="name_title">Title</Label>
            <Input id="name_title" placeholder="Dr., Ông, Bà…" disabled={busy} {...register('name_title')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="name_prefix">Surname prefix</Label>
            <Input id="name_prefix" placeholder="van, de, đặng…" disabled={busy} {...register('name_prefix')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="name_suffix">Suffix</Label>
            <Input id="name_suffix" placeholder="Jr., III…" disabled={busy} {...register('name_suffix')} />
          </div>
          {/* GenderSelector renders its own label */}
          <div className="space-y-2">
            <Controller
              name="gender"
              control={control}
              render={({ field }) => (
                <GenderSelector value={field.value ?? 2} onChange={field.onChange} disabled={busy} />
              )}
            />
          </div>
        </div>

        <div className="space-y-1 border-t pt-4">
          <Controller
            name="private"
            control={control}
            render={({ field }) => (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={field.value === true}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  disabled={busy}
                />
                Mark this record private
              </label>
            )}
          />
          <p className="pl-6 text-xs text-muted-foreground">
            Hidden from guest viewers; family members with edit rights still see it.
          </p>
        </div>

        <div className="flex justify-end border-t pt-4">
          <Button type="submit" disabled={busy || refreshing || !isDirty}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {busy ? 'Saving…' : 'Save names & privacy'}
          </Button>
        </div>
      </form>
    </EditSection>
  )
}
