/**
 * Gender Selector Component
 * Select gender with icons for Person forms
 */

'use client'

import * as React from 'react'
import { Check, User, Users } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { FEMALE, GENDER_OPTIONS, MALE, OTHER, UNKNOWN } from '@/lib/people/gender'
import { cn } from '@/lib/utils'
import { t } from '@/lib/i18n'

export interface GenderSelectorProps {
  value?: number
  onChange?: (value: number) => void
  disabled?: boolean
  className?: string
}

// Codes come from lib/people/gender.ts — Gramps' own (0 = female, 2 =
// unknown). This list used to say 2 = Female, so choosing Female wrote
// "unknown" into the record.
const LOOK = (value: number) =>
  value === OTHER
    ? { icon: Users, color: 'text-purple-500' }
    : value === MALE
      ? { icon: User, color: 'text-blue-500' }
      : value === FEMALE
        ? { icon: User, color: 'text-pink-500' }
        : { icon: User, color: 'text-gray-500' }

const genders = GENDER_OPTIONS.map((option) => ({ ...option, ...LOOK(option.value) }))

export function GenderSelector({ value = UNKNOWN, onChange, disabled, className }: GenderSelectorProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <Label>{t('Gender')}</Label>
      <div className="grid grid-cols-4 gap-2">
        {genders.map((gender) => {
          const Icon = gender.icon
          const isSelected = value === gender.value

          return (
            <button
              key={gender.value}
              type="button"
              onClick={() => onChange?.(gender.value)}
              disabled={disabled}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 rounded-md border-2 p-3 transition-all hover:bg-accent',
                isSelected
                  ? 'border-primary bg-accent'
                  : 'border-muted hover:border-muted-foreground/50',
                disabled && 'cursor-not-allowed opacity-50'
              )}
            >
              <Icon className={cn('h-5 w-5', isSelected ? 'text-primary' : gender.color)} />
              <span className="text-xs font-medium">{t(gender.label)}</span>
              {isSelected && (
                <div className="absolute right-1 top-1">
                  <Check className="h-4 w-4 text-primary" />
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
