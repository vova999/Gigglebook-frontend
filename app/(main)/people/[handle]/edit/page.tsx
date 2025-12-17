'use client'

import { use, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Save, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { GenderSelector } from '@/components/forms/gender-selector'
import { UpdatePersonSchema } from '@/lib/schemas/person'
import { usePerson, useUpdatePerson, useDeletePerson } from '@/hooks/use-people'
import type { z } from 'zod'

type PersonFormData = z.infer<typeof UpdatePersonSchema>

interface EditPersonPageProps {
  params: Promise<{ handle: string }>
}

export default function EditPersonPage({ params }: EditPersonPageProps) {
  const { handle } = use(params)
  const router = useRouter()

  // Fetch person data from API
  const { data: person, isLoading: fetchLoading, error } = usePerson(handle)
  const updatePerson = useUpdatePerson()
  const deletePerson = useDeletePerson()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty },
    reset,
  } = useForm<PersonFormData>({
    resolver: zodResolver(UpdatePersonSchema),
    defaultValues: {
      name_given: '',
      name_surname: '',
      name_prefix: '',
      name_suffix: '',
      name_nick: '',
      gender: 0,
    },
  })

  // Reset form when person data is loaded
  useEffect(() => {
    if (person && !fetchLoading) {
      reset({
        name_given: person.name_given || '',
        name_surname: person.name_surname || '',
        name_prefix: person.name_prefix || '',
        name_suffix: person.name_suffix || '',
        name_nick: person.name_nick || '',
        gender: person.gender ?? 0,
      })
    }
  }, [person, fetchLoading, reset])

  // Show loading state
  if (fetchLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <p className="text-muted-foreground">Loading person...</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error || !person) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">Person not found</h2>
          <p className="mb-4 text-muted-foreground">
            {error ? 'Failed to load person data.' : 'This person does not exist.'}
          </p>
          <Button asChild>
            <Link href="/people">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to People
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const onSubmit = async (data: PersonFormData) => {
    try {
      await updatePerson.mutateAsync({ handle, data })
      router.push(`/people/${handle}`)
    } catch (error) {
      // Error toast is handled by useUpdatePerson hook
      console.error('Failed to update person:', error)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this person? This action cannot be undone.')) {
      return
    }

    try {
      await deletePerson.mutateAsync(handle)
      router.push('/people')
    } catch (error) {
      // Error toast is handled by useDeletePerson hook
      console.error('Failed to delete person:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/people/${handle}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Cancel
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Edit Person</h1>
          <Badge variant="outline" className="font-mono">
            {person.gramps_id}
          </Badge>
        </div>
        <Button
          variant="destructive"
          size="sm"
          onClick={handleDelete}
          disabled={deletePerson.isPending || updatePerson.isPending}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </Button>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              {/* Given Name */}
              <div className="space-y-2">
                <Label htmlFor="name_given">
                  Given Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name_given"
                  placeholder="John"
                  disabled={updatePerson.isPending}
                  {...register('name_given')}
                />
                {errors.name_given && (
                  <p className="text-sm text-destructive">{errors.name_given.message}</p>
                )}
              </div>

              {/* Surname */}
              <div className="space-y-2">
                <Label htmlFor="name_surname">
                  Surname <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name_surname"
                  placeholder="Smith"
                  disabled={updatePerson.isPending}
                  {...register('name_surname')}
                />
                {errors.name_surname && (
                  <p className="text-sm text-destructive">{errors.name_surname.message}</p>
                )}
              </div>

              {/* Prefix */}
              <div className="space-y-2">
                <Label htmlFor="name_prefix">Prefix</Label>
                <Input
                  id="name_prefix"
                  placeholder="Dr., Mr., Mrs., etc."
                  disabled={updatePerson.isPending}
                  {...register('name_prefix')}
                />
              </div>

              {/* Suffix */}
              <div className="space-y-2">
                <Label htmlFor="name_suffix">Suffix</Label>
                <Input
                  id="name_suffix"
                  placeholder="Jr., Sr., III, etc."
                  disabled={updatePerson.isPending}
                  {...register('name_suffix')}
                />
              </div>

              {/* Nickname */}
              <div className="space-y-2">
                <Label htmlFor="name_nick">Nickname</Label>
                <Input
                  id="name_nick"
                  placeholder="Johnny"
                  disabled={updatePerson.isPending}
                  {...register('name_nick')}
                />
              </div>

              {/* Gender */}
              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <Controller
                  name="gender"
                  control={control}
                  render={({ field }) => (
                    <GenderSelector
                      value={field.value}
                      onChange={field.onChange}
                      disabled={updatePerson.isPending}
                    />
                  )}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between border-t pt-6">
              <Button variant="outline" asChild disabled={updatePerson.isPending}>
                <Link href={`/people/${handle}`}>Cancel</Link>
              </Button>
              <Button type="submit" disabled={updatePerson.isPending || !isDirty}>
                {updatePerson.isPending ? (
                  <>
                    <svg
                      className="-ml-1 mr-2 h-4 w-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
