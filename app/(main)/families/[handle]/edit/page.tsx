'use client'

import { use, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Save, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PersonSelector } from '@/components/forms/person-selector'
import { UpdateFamilySchema } from '@/lib/schemas/family'
import { useFamily, useUpdateFamily, useDeleteFamily } from '@/hooks/use-families'
import type { z } from 'zod'
import { t } from '@/lib/i18n'

type FamilyFormData = z.infer<typeof UpdateFamilySchema>

interface EditFamilyPageProps {
  params: Promise<{ handle: string }>
}

export default function EditFamilyPage({ params }: EditFamilyPageProps) {
  const { handle } = use(params)
  const router = useRouter()

  // Fetch family data from API
  const { data: family, isLoading: fetchLoading, error } = useFamily(handle)
  const updateFamily = useUpdateFamily()
  const deleteFamily = useDeleteFamily()

  const {
    handleSubmit,
    control,
    formState: { errors, isDirty },
    reset,
  } = useForm<FamilyFormData>({
    resolver: zodResolver(UpdateFamilySchema),
    defaultValues: {
      father_handle: '',
      mother_handle: '',
      relationship: 'Married',
    },
  })

  // Reset form when family data is loaded
  useEffect(() => {
    if (family && !fetchLoading) {
      reset({
        father_handle: family.father_handle || '',
        mother_handle: family.mother_handle || '',
        relationship: family.relationship || 'Married',
      })
    }
  }, [family, fetchLoading, reset])

  // Show loading state
  if (fetchLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <p className="text-muted-foreground">{t('Loading family...')}</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error || !family) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Family not found')}</h2>
          <p className="mb-4 text-muted-foreground">
            {error ? t('Failed to load family data.') : t('This family does not exist.')}
          </p>
          <Button asChild>
            <Link href="/families">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Families')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const onSubmit = async (data: FamilyFormData) => {
    try {
      await updateFamily.mutateAsync({ handle, data })
      router.push(`/families/${handle}`)
    } catch (error) {
      // Error toast is handled by useUpdateFamily hook
      console.error('Failed to update family:', error)
    }
  }

  const handleDelete = async () => {
    if (!confirm(t('Are you sure you want to delete this family? This action cannot be undone.'))) {
      return
    }

    try {
      await deleteFamily.mutateAsync(handle)
      router.push('/families')
    } catch (error) {
      // Error toast is handled by useDeleteFamily hook
      console.error('Failed to delete family:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/families/${handle}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Cancel')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Edit Family')}</h1>
          <Badge variant="outline" className="font-mono">
            {family.gramps_id}
          </Badge>
        </div>
        <Button
          variant="destructive"
          size="sm"
          onClick={handleDelete}
          disabled={deleteFamily.isPending || updateFamily.isPending}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          {t('Delete')}
        </Button>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>{t('Family Information')}</CardTitle>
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
                      disabled={updateFamily.isPending}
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
                      disabled={updateFamily.isPending}
                    />
                  )}
                />
                {errors.mother_handle && (
                  <p className="text-sm text-destructive">{t(errors.mother_handle.message ?? '')}</p>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between border-t pt-6">
              <Button variant="outline" asChild disabled={updateFamily.isPending}>
                <Link href={`/families/${handle}`}>{t('Cancel')}</Link>
              </Button>
              <Button type="submit" disabled={updateFamily.isPending || !isDirty}>
                {updateFamily.isPending ? (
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
                    {t('Saving...')}
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    {t('Save Changes')}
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
