/**
 * Date Picker Component for Gramps Dates
 * Supports exact dates, ranges, and quality indicators (estimated/calculated)
 */

'use client'

import * as React from 'react'
import { Calendar as CalendarIcon, X } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/dist/style.css'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { julianDay } from '@/lib/dates/fuzzy-date'
import type { Date as GrampsDate } from '@/types/models'
import { getLocale, LOCALE_TAGS, t } from '@/lib/i18n'

export interface DatePickerProps {
  value?: GrampsDate
  onChange?: (date: GrampsDate | undefined) => void
  label?: string
  placeholder?: string
  disabled?: boolean
  className?: string
}

// Gramps date constants. English keys — `formatGrampsDate` translates them
// as it composes the label.
const DATE_MODIFIERS = {
  0: 'Regular',
  1: 'Before',
  2: 'After',
  3: 'About',
  4: 'Range',
  5: 'Span',
  6: 'Text only',
}

const DATE_QUALITY = {
  0: 'Regular',
  1: 'Estimated',
  2: 'Calculated',
}

/**
 * JavaScript Date to Gramps `dateval`.
 *
 * The order is [day, month, year, slash] — day FIRST, and the trailing entry
 * is a boolean. This file had it as [year, month, day] in both directions,
 * which read every stored date as if the day were the year (8 Sep 1930 came
 * back as the year 8) and wrote the reverse back.
 */
function dateToDateval(date: Date): (number | boolean)[] {
  return [date.getDate(), date.getMonth() + 1, date.getFullYear(), false]
}

/** Gramps `dateval` ([day, month, year, slash]) to a JavaScript Date. */
function datevalToDate(dateval: (number | boolean)[]): Date | undefined {
  if (!dateval || dateval.length < 3) return undefined
  const [day, month, year] = dateval.map((part) => (typeof part === 'number' ? part : 0))
  if (!year) return undefined
  return new Date(year, (month || 1) - 1, day || 1)
}

/**
 * Format Gramps date for display
 */
export function formatGrampsDate(date?: GrampsDate): string {
  if (!date) return ''

  // If text is provided, use it
  if (date.text) return date.text

  const modifierKey = DATE_MODIFIERS[date.modifier as keyof typeof DATE_MODIFIERS] || ''
  const modifier = modifierKey ? t(modifierKey) : ''
  const quality =
    date.quality !== 0
      ? ` (${t(DATE_QUALITY[date.quality as keyof typeof DATE_QUALITY])})`
      : ''

  if (!date.dateval || date.dateval.length === 0) {
    return `${modifier}${quality}`.trim()
  }

  const jsDate = datevalToDate(date.dateval)
  if (!jsDate) return ''

  // The order and the month's name both change with the language, so this
  // is Intl's job, not a fixed 'MMM d, yyyy' pattern.
  const dateStr = jsDate.toLocaleDateString(LOCALE_TAGS[getLocale()], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return `${modifier ? modifier + ' ' : ''}${dateStr}${quality}`
}

export function DatePicker({
  value,
  onChange,
  label,
  placeholder = t('Select date'),
  disabled,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [textInput, setTextInput] = React.useState(value?.text || '')
  const [modifier, setModifier] = React.useState<number>(value?.modifier ?? 0)
  const [quality, setQuality] = React.useState<number>(value?.quality ?? 0)

  // Convert Gramps dateval to JS Date for the calendar
  const selectedDate = value?.dateval ? datevalToDate(value.dateval) : undefined

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) {
      onChange?.(undefined)
      setOpen(false)
      return
    }

    const dateval = dateToDateval(date)
    // A Julian day, which is what Gramps stores and sorts on — not a Unix
    // timestamp, which is negative for every date before 1970 and would file
    // most of a family tree ahead of everything else.
    const sortval = julianDay(date.getFullYear(), date.getMonth() + 1, date.getDate())

    const grampsDate: GrampsDate = {
      _class: 'Date',
      calendar: 0, // Gregorian
      modifier,
      quality,
      dateval,
      sortval,
      text: textInput || undefined,
    }

    onChange?.(grampsDate)
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.(undefined)
    setTextInput('')
    setModifier(0)
    setQuality(0)
  }

  const handleTextInput = () => {
    if (!textInput.trim()) return

    const grampsDate: GrampsDate = {
      _class: 'Date',
      calendar: 0,
      modifier: 6, // Text only
      quality: 0,
      dateval: [],
      sortval: 0,
      text: textInput,
    }

    onChange?.(grampsDate)
    setOpen(false)
  }

  return (
    <div className={cn('space-y-2', className)}>
      {label && <Label>{label}</Label>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            disabled={disabled}
            className={cn(
              'w-full justify-start text-left font-normal',
              !value && 'text-muted-foreground'
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {value ? formatGrampsDate(value) : placeholder}
            {value && !disabled && (
              <X
                className="ml-auto h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
                onClick={handleClear}
              />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-4" align="start">
          <div className="space-y-4">
            <div className="grid gap-2">
              <div className="flex gap-2">
                <div className="flex-1">
                  <Label htmlFor="modifier" className="text-xs">
                    {t('Modifier')}
                  </Label>
                  <Select
                    value={modifier.toString()}
                    onValueChange={(val) => setModifier(parseInt(val))}
                  >
                    <SelectTrigger id="modifier" className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(DATE_MODIFIERS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1">
                  <Label htmlFor="quality" className="text-xs">
                    {t('Quality')}
                  </Label>
                  <Select
                    value={quality.toString()}
                    onValueChange={(val) => setQuality(parseInt(val))}
                  >
                    <SelectTrigger id="quality" className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(DATE_QUALITY).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="text-input" className="text-xs">
                  {t('Text Input (optional)')}
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="text-input"
                    placeholder={t('Enter date as text')}
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    className="h-8"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleTextInput}
                    disabled={!textInput.trim()}
                  >
                    {t('Use Text')}
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-md border">
              <DayPicker
                mode="single"
                selected={selectedDate}
                onSelect={handleDateSelect}
                disabled={disabled}
                initialFocus
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}

/**
 * Date Quality Selector
 * Select date quality: Regular, Estimated, Calculated
 */
export interface DateQualitySelectorProps {
  value?: number // 0=regular, 1=estimated, 2=calculated
  onChange?: (value: number) => void
  disabled?: boolean
}

export function DateQualitySelector({ value = 0, onChange, disabled }: DateQualitySelectorProps) {
  const qualities = [
    { value: 0, label: t('Regular') },
    { value: 1, label: t('Estimated') },
    { value: 2, label: t('Calculated') },
  ]

  return (
    <div className="flex items-center gap-2">
      <Label className="text-sm">{t('Quality:')}</Label>
      <div className="flex gap-1">
        {qualities.map((quality) => (
          <button
            key={quality.value}
            type="button"
            onClick={() => onChange?.(quality.value)}
            disabled={disabled}
            className={cn(
              'rounded px-3 py-1 text-xs transition-colors',
              value === quality.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80',
              disabled && 'cursor-not-allowed opacity-50'
            )}
          >
            {quality.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * Date Modifier Selector
 * Select date modifier: Regular, Before, After, About, Range, Span
 */
export interface DateModifierSelectorProps {
  value?: number // 0=regular, 1=before, 2=after, 3=about, 4=range, 5=span
  onChange?: (value: number) => void
  disabled?: boolean
}

export function DateModifierSelector({
  value = 0,
  onChange,
  disabled,
}: DateModifierSelectorProps) {
  const modifiers = [
    { value: 0, label: t('Exact') },
    { value: 1, label: t('Before') },
    { value: 2, label: t('After') },
    { value: 3, label: t('About') },
    { value: 4, label: t('Range') },
    { value: 5, label: t('Span') },
  ]

  return (
    <div className="flex items-center gap-2">
      <Label className="text-sm">{t('Modifier:')}</Label>
      <div className="flex flex-wrap gap-1">
        {modifiers.map((modifier) => (
          <button
            key={modifier.value}
            type="button"
            onClick={() => onChange?.(modifier.value)}
            disabled={disabled}
            className={cn(
              'rounded px-3 py-1 text-xs transition-colors',
              value === modifier.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80',
              disabled && 'cursor-not-allowed opacity-50'
            )}
          >
            {modifier.label}
          </button>
        ))}
      </div>
    </div>
  )
}
