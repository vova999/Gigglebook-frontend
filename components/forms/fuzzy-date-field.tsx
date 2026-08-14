'use client'

/**
 * A date field for history, not for appointments.
 *
 * A calendar widget assumes you know the day and can click to it; family
 * memory rarely works that way. What people actually know is "1952",
 * "March 1952", "before 1975", "around 1940" — so this field takes a year
 * first, lets the month and day stay empty, and offers the fuzziness
 * (about / before / after) that Gramps records natively.
 *
 * The data half — the form value and both directions of the wire
 * conversion — lives in `lib/dates/fuzzy-date` (pure, unit-tested); this
 * file is just the control, and re-exports the old names so existing
 * imports keep working.
 */

import * as React from 'react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  FUZZY_MODIFIERS,
  MONTHS,
  describeFuzzyDate,
  parseDatePart,
  type FuzzyDateValue,
} from '@/lib/dates/fuzzy-date'

export {
  emptyFuzzyDate,
  fuzzyDateToGramps,
  fuzzyDateFromGramps,
  describeFuzzyDate,
  lifeEventFrom,
} from '@/lib/dates/fuzzy-date'
export type { FuzzyDateValue, FuzzyFromGramps } from '@/lib/dates/fuzzy-date'

export interface FuzzyDateFieldProps {
  value: FuzzyDateValue
  onChange: (value: FuzzyDateValue) => void
  disabled?: boolean
  className?: string
  /** Prefix for input ids, so two fields on one page stay distinct. */
  idPrefix: string
}

export function FuzzyDateField({
  value,
  onChange,
  disabled,
  className,
  idPrefix,
}: FuzzyDateFieldProps) {
  const preview = describeFuzzyDate(value)
  const hasMonth = parseDatePart(value.month, 12) > 0

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={String(value.modifier)}
          onValueChange={(v) => onChange({ ...value, modifier: parseInt(v, 10) })}
          disabled={disabled}
        >
          <SelectTrigger className="w-[92px]" aria-label="How exact is this date?">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FUZZY_MODIFIERS.map((mod) => (
              <SelectItem key={mod.value} value={String(mod.value)}>
                {mod.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          id={`${idPrefix}-day`}
          inputMode="numeric"
          placeholder="Day"
          className="w-[64px]"
          value={value.day}
          onChange={(e) => onChange({ ...value, day: e.target.value.replace(/\D/g, '') })}
          // A day without a month is meaningless in the record; keep the
          // field visible (so the shape reads day-month-year) but inert.
          disabled={disabled || !hasMonth}
          maxLength={2}
        />

        <Select
          value={value.month || 'none'}
          onValueChange={(v) =>
            onChange({ ...value, month: v === 'none' ? '' : v, ...(v === 'none' ? { day: '' } : {}) })
          }
          disabled={disabled}
        >
          <SelectTrigger className="w-[120px]" aria-label="Month">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Month —</SelectItem>
            {MONTHS.map((name, index) => (
              <SelectItem key={name} value={String(index + 1)}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          id={`${idPrefix}-year`}
          inputMode="numeric"
          placeholder="Year"
          className="w-[80px]"
          value={value.year}
          onChange={(e) => onChange({ ...value, year: e.target.value.replace(/\D/g, '') })}
          disabled={disabled}
          maxLength={4}
        />
      </div>
      {preview ? (
        <p className="text-xs text-muted-foreground">Will be recorded as “{preview}”.</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          A year is enough — month and day only if known.
        </p>
      )}
    </div>
  )
}
