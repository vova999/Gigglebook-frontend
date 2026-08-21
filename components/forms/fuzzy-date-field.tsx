'use client'

/**
 * A date field for history, not for appointments.
 *
 * A calendar widget assumes you know the day and can click to it; family
 * memory rarely works that way. What people actually know is "1952",
 * "March 1952", "before 1975", "around 1940" — and, for the elders, often a
 * lunar date: "ngày 20 tháng 3 âm lịch". So this field takes a year first,
 * lets the month and day stay empty, offers the fuzziness (about / before /
 * after) that Gramps records natively, and speaks both calendars: the
 * Solar/Lunar toggle re-expresses a complete date in the other calendar, and
 * lunar entry is converted to the Gregorian date the record actually stores.
 *
 * Every calendar word on screen comes from `lib/dates/lunar` so it follows
 * the app's language (Vietnamese reads that toggle as DL/ÂL); this file
 * holds no calendar vocabulary of its own.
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
  lunarEntryState,
  parseDatePart,
  withCalendar,
  type FuzzyCalendar,
  type FuzzyDateValue,
} from '@/lib/dates/fuzzy-date'
import {
  calendarFullName,
  calendarName,
  leapMonthOf,
  lunarEchoOf,
  lunarIncompleteHint,
  lunarMonthLabel,
} from '@/lib/dates/lunar'
import { t } from '@/lib/i18n'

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

const CALENDARS: FuzzyCalendar[] = ['solar', 'lunar']

/**
 * The month select speaks its calendar: solar months have names, lunar
 * months have numbers (and one of them can repeat as a leap month).
 */
function monthItemLabel(month: number, lunar: boolean, leap: boolean): string {
  if (!lunar) return MONTHS[month - 1] ?? String(month)
  return lunarMonthLabel(month, leap)
}

/**
 * The line under the row, which speaks only when it has something to say:
 * what the record will hold, or why it cannot hold what was typed. An empty
 * field gets no line at all — a year alone is a perfectly good solar date,
 * so there is nothing to explain until something is wrong.
 *
 * Lunar is the exception: half a lunar date converts to nothing (see
 * lunarEntryState), so once digits are in the field an incomplete one is a
 * refusal, and reads in the same red as an impossible one.
 */
function PreviewLine({ value }: { value: FuzzyDateValue }) {
  const recorded = describeFuzzyDate(value)

  if (value.calendar === 'lunar') {
    const state = lunarEntryState(value)
    if (state.kind === 'incomplete') {
      const started = Boolean(value.year || value.month || value.day)
      if (!started) return null
      return <p className="text-xs text-destructive">{lunarIncompleteHint()}</p>
    }
    if (state.kind === 'invalid') {
      return <p className="text-xs text-destructive">{state.reason}</p>
    }
    return (
      <p className="text-xs text-muted-foreground">
        {t('{stated} — will be recorded as “{recorded}”.', {
          stated: state.label,
          recorded,
        })}
      </p>
    )
  }

  if (!recorded) return null

  const echo = lunarEchoOf(
    parseInt(value.year, 10) || 0,
    parseDatePart(value.month, 12),
    parseDatePart(value.day, 31)
  )
  return (
    <p className="text-xs text-muted-foreground">
      {t('Will be recorded as “{recorded}”.', { recorded })}
      {echo ? ` · ${echo}` : ''}
    </p>
  )
}

export function FuzzyDateField({
  value,
  onChange,
  disabled,
  className,
  idPrefix,
}: FuzzyDateFieldProps) {
  const lunar = value.calendar === 'lunar'
  const hasMonth = parseDatePart(value.month, 12) > 0

  // Which month doubles as nhuận this year — only offered once the year is
  // typed, since the same month number leaps in one year and not the next.
  const leapMonth = lunar ? leapMonthOf(parseInt(value.year, 10) || 0) : null
  // Encode leap in the select value ('6' vs '6n') so one control carries both.
  const monthKey = value.month ? `${value.month}${value.leap ? 'n' : ''}` : 'none'
  // A stale nhuận pick (the year changed under it) still needs an item to
  // display; the preview explains why it won't convert.
  const staleLeapKey =
    lunar && value.leap && value.month && leapMonth !== parseDatePart(value.month, 12)
      ? `${value.month}n`
      : null

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={String(value.modifier)}
          onValueChange={(v) => onChange({ ...value, modifier: parseInt(v, 10) })}
          disabled={disabled}
        >
          <SelectTrigger className="w-[92px]" aria-label={t('How exact is this date?')}>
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
          placeholder={t('Day')}
          className="w-[64px]"
          value={value.day}
          onChange={(e) => onChange({ ...value, day: e.target.value.replace(/\D/g, '') })}
          // A day without a month is meaningless in the record; keep the
          // field visible (so the shape reads day-month-year) but inert.
          disabled={disabled || !hasMonth}
          maxLength={2}
        />

        <Select
          value={monthKey}
          onValueChange={(v) => {
            if (v === 'none') {
              onChange({ ...value, month: '', day: '', leap: false })
              return
            }
            const leap = v.endsWith('n')
            onChange({ ...value, month: leap ? v.slice(0, -1) : v, leap })
          }}
          disabled={disabled}
        >
          <SelectTrigger className={cn(lunar ? 'w-[156px]' : 'w-[120px]')} aria-label={t('Month')}>
            <SelectValue placeholder={t('Month')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">{t('Month —')}</SelectItem>
            {Array.from({ length: 12 }, (_, index) => index + 1).flatMap((month) => [
              <SelectItem key={month} value={String(month)}>
                {monthItemLabel(month, lunar, false)}
              </SelectItem>,
              ...(lunar && leapMonth === month
                ? [
                    <SelectItem key={`${month}n`} value={`${month}n`}>
                      {monthItemLabel(month, true, true)}
                    </SelectItem>,
                  ]
                : []),
            ])}
            {staleLeapKey && (
              <SelectItem value={staleLeapKey}>
                {monthItemLabel(parseDatePart(value.month, 12), true, true)}
              </SelectItem>
            )}
          </SelectContent>
        </Select>

        <Input
          id={`${idPrefix}-year`}
          inputMode="numeric"
          placeholder={t('Year')}
          className="w-[80px]"
          value={value.year}
          onChange={(e) => onChange({ ...value, year: e.target.value.replace(/\D/g, '') })}
          disabled={disabled}
          maxLength={4}
        />

        <div
          role="group"
          aria-label={t('Calendar')}
          className="flex overflow-hidden rounded-md border text-xs font-medium"
        >
          {CALENDARS.map((kind) => (
            <button
              key={kind}
              type="button"
              title={calendarFullName(kind)}
              aria-pressed={value.calendar === kind}
              disabled={disabled}
              onClick={() => onChange(withCalendar(value, kind))}
              className={cn(
                'px-2.5 py-2 transition-colors',
                value.calendar === kind
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background text-muted-foreground hover:bg-muted'
              )}
            >
              {calendarName(kind)}
            </button>
          ))}
        </div>
      </div>
      <PreviewLine value={value} />
    </div>
  )
}
