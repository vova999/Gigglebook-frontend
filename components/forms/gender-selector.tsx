/**
 * Gender Selector Component
 * Select gender with icons for Person forms
 */

'use client'

import * as React from 'react'
import { Check, User, Users } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface GenderSelectorProps {
  value?: number
  onChange?: (value: number) => void
  disabled?: boolean
  className?: string
}

const genders = [
  { value: 0, label: 'Unknown', icon: User, color: 'text-gray-500' },
  { value: 1, label: 'Male', icon: User, color: 'text-blue-500' },
  { value: 2, label: 'Female', icon: User, color: 'text-pink-500' },
  { value: 3, label: 'Other', icon: Users, color: 'text-purple-500' },
]

export function GenderSelector({ value = 0, onChange, disabled, className }: GenderSelectorProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <Label>Gender</Label>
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
              <span className="text-xs font-medium">{gender.label}</span>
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
