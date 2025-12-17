'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { GenderSelector } from '@/components/forms/gender-selector'
import { CreatePersonSchema } from '@/lib/schemas/person'
import { useCreatePerson } from '@/hooks/use-people'
import type { z } from 'zod'

type NewPersonFormData = z.infer<typeof CreatePersonSchema>

export default function NewPersonPage() {
  const router = useRouter()
  const createPerson = useCreatePerson()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<NewPersonFormData>({
    resolver: zodResolver(CreatePersonSchema),
    defaultValues: {
      gender: 0, // 0 = Unknown
      private: false,
    },
  })

  const onSubmit = async (data: NewPersonFormData) => {
    try {
      const result = await createPerson.mutateAsync(data)

      // Navigate to the newly created person's detail page
      if (result && 'handle' in result) {
        router.push(`/people/${result.handle}`)
      } else {
        router.push('/people')
      }
    } catch (error) {
      // Error toast is handled by useCreatePerson hook
      console.error('Failed to create person:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/people">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to People
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Add New Person</h1>
        <p className="text-muted-foreground">Create a new person in your family tree</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>
              Enter the basic information for this person. You can add more details later.
            </CardDescription>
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
                  disabled={createPerson.isPending}
                  autoFocus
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
                  disabled={createPerson.isPending}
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
                  disabled={createPerson.isPending}
                  {...register('name_prefix')}
                />
              </div>

              {/* Suffix */}
              <div className="space-y-2">
                <Label htmlFor="name_suffix">Suffix</Label>
                <Input
                  id="name_suffix"
                  placeholder="Jr., Sr., III, etc."
                  disabled={createPerson.isPending}
                  {...register('name_suffix')}
                />
              </div>

              {/* Nickname */}
              <div className="space-y-2">
                <Label htmlFor="name_nick">Nickname</Label>
                <Input
                  id="name_nick"
                  placeholder="Johnny"
                  disabled={createPerson.isPending}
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
                      disabled={createPerson.isPending}
                    />
                  )}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between border-t pt-6">
              <Button variant="outline" asChild disabled={createPerson.isPending}>
                <Link href="/people">Cancel</Link>
              </Button>
              <Button type="submit" disabled={createPerson.isPending}>
                {createPerson.isPending ? (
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
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Create Person
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Help Text */}
      <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950">
        <CardContent className="pt-6">
          <p className="text-sm text-blue-900 dark:text-blue-100">
            <strong>Tip:</strong> After creating this person, you can add more details like
            birth/death events, relationships, media, and notes from their detail page.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
