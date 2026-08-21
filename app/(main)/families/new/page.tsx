'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PersonSelector } from '@/components/forms/person-selector'
import { CreateFamilySchema } from '@/lib/schemas/family'
import { useCreateFamily } from '@/hooks/use-families'
import type { z } from 'zod'
import { t } from '@/lib/i18n'

type NewFamilyFormData = z.infer<typeof CreateFamilySchema>

export default function NewFamilyPage() {
  const router = useRouter()
  const createFamily = useCreateFamily()

  const {
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<NewFamilyFormData>({
    resolver: zodResolver(CreateFamilySchema),
    defaultValues: {
      relationship: 'Married',
    },
  })

  const onSubmit = async (data: NewFamilyFormData) => {
    try {
      const result = await createFamily.mutateAsync(data)

      // Navigate to the newly created family's detail page
      if (result && 'handle' in result) {
        router.push(`/families/${result.handle}`)
      } else {
        router.push('/families')
      }
    } catch (error) {
      // Error toast is handled by useCreateFamily hook
      console.error('Failed to create family:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/families">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Families')}
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{t('Add New Family')}</h1>
        <p className="text-muted-foreground">{t('Create a new family relationship in your family tree')}</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Family Information')}</CardTitle>
            <CardDescription>
              {t('Select the parents for this family. You must specify at least one parent.')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              {/* Father */}
              <div className="space-y-2">
                <Label htmlFor="father_handle">{t('Father')}</Label>
                <Controller
                  name="father_handle"
                  control={control}
                  render={({ field }) => (
                    <PersonSelector
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={t('Select father')}
                      disabled={createFamily.isPending}
                    />
                  )}
                />
                {errors.father_handle && (
                  <p className="text-sm text-destructive">{t(errors.father_handle.message ?? '')}</p>
                )}
              </div>

              {/* Mother */}
              <div className="space-y-2">
                <Label htmlFor="mother_handle">{t('Mother')}</Label>
                <Controller
                  name="mother_handle"
                  control={control}
                  render={({ field }) => (
                    <PersonSelector
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={t('Select mother')}
                      disabled={createFamily.isPending}
                    />
                  )}
                />
                {errors.mother_handle && (
                  <p className="text-sm text-destructive">{t(errors.mother_handle.message ?? '')}</p>
                )}
              </div>
            </div>

            {/* Form-level error */}
            {errors.root && (
              <div className="rounded-md border border-destructive bg-destructive/10 p-3">
                <p className="text-sm text-destructive">{t(errors.root.message ?? '')}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between border-t pt-6">
              <Button variant="outline" asChild disabled={createFamily.isPending}>
                <Link href="/families">{t('Cancel')}</Link>
              </Button>
              <Button type="submit" disabled={createFamily.isPending}>
                {createFamily.isPending ? (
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
                    {t('Creating...')}
                  </>
                ) : (
                  <>
                    <Users className="mr-2 h-4 w-4" />
                    {t('Create Family')}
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
            <strong>{t('Tip:')}</strong> {t('After creating this family, you can add children, events, and other details from the family detail page.')}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
