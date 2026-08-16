'use client'

/**
 * "Remembered by: Lunar | Solar" — which calendar a death anniversary
 * follows. A property of the DECEASED stored on the death event (see
 * lib/dates/remembrance), independent of how the date happened to be
 * typed, so this is its own control rather than a mode of the date field.
 * The pill mirrors the FuzzyDateField calendar toggle so the two read as
 * the same kind of switch.
 */

import { calendarFullName, calendarName, remembranceLabel } from '@/lib/dates/lunar'
import type { Observance } from '@/lib/dates/remembrance'
import { cn } from '@/lib/utils'

export function ObservanceToggle({
  value,
  onChange,
  disabled,
}: {
  value: Observance
  onChange: (observance: Observance) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground">{remembranceLabel()}</span>
      <div
        role="group"
        aria-label={remembranceLabel()}
        className="flex overflow-hidden rounded-md border text-xs font-medium"
      >
        {(['lunar', 'solar'] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            title={calendarFullName(kind)}
            aria-pressed={value === kind}
            disabled={disabled}
            onClick={() => onChange(kind)}
            className={cn(
              'px-2.5 py-2 transition-colors',
              value === kind
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground hover:bg-muted'
            )}
          >
            {calendarName(kind)}
          </button>
        ))}
      </div>
    </div>
  )
}
