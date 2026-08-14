'use client'

/**
 * A place picker that never dead-ends.
 *
 * The older selector could only choose places that already exist — useless
 * in a fresh tree, where the first hundred people all need places that
 * nobody has entered yet. Here, typing a name that isn't in the tree offers
 * to record it as a new place; the actual Place row is created in the same
 * transaction as the person (see lib/api/person-create.ts), so cancelling
 * the form leaves nothing behind.
 */

import * as React from 'react'
import { Check, ChevronsUpDown, MapPin, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { usePlaces } from '@/hooks/use-places'
import type { PlaceValue } from '@/lib/api/person-create'
import type { Place } from '@/types/models'

/** The API serialises Place.name as a PlaceName object; older rows may carry a bare string. */
export const placeLabel = (place: Place): string => {
  const name = place.name as unknown
  if (typeof name === 'string' && name) return name
  if (name && typeof name === 'object' && 'value' in name) {
    const value = (name as { value?: string }).value
    if (value) return value
  }
  return place.gramps_id
}

export interface PlaceFieldProps {
  value?: PlaceValue
  onChange: (value: PlaceValue | undefined) => void
  disabled?: boolean
  placeholder?: string
  className?: string
}

export function PlaceField({
  value,
  onChange,
  disabled,
  placeholder = 'Where?',
  className,
}: PlaceFieldProps) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const { data: places = [], isLoading } = usePlaces()

  const matches = React.useMemo(() => {
    const q = query.trim().toLocaleLowerCase()
    const named = places.map((place) => ({ place, label: placeLabel(place) }))
    if (!q) return named.slice(0, 25)
    return named.filter(({ label }) => label.toLocaleLowerCase().includes(q)).slice(0, 25)
  }, [places, query])

  const trimmedQuery = query.trim()
  // Offer "record as new" unless something in the tree already has exactly
  // this name — picking the existing row is almost always what's meant.
  const exactExists = matches.some(
    ({ label }) => label.toLocaleLowerCase() === trimmedQuery.toLocaleLowerCase()
  )

  const shownLabel =
    value?.kind === 'existing' ? value.label : value?.kind === 'new' ? value.name : ''

  const choose = (next: PlaceValue | undefined) => {
    onChange(next)
    setOpen(false)
    setQuery('')
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            'w-full justify-start font-normal',
            !shownLabel && 'text-muted-foreground',
            className
          )}
        >
          <MapPin className="mr-2 h-4 w-4 shrink-0 opacity-60" />
          <span className="truncate">{shownLabel || placeholder}</span>
          {value?.kind === 'new' && (
            <span className="ml-2 shrink-0 rounded bg-accent px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-accent-foreground">
              new place
            </span>
          )}
          {shownLabel && !disabled ? (
            <X
              className="ml-auto h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
              onClick={(e) => {
                e.stopPropagation()
                onChange(undefined)
              }}
            />
          ) : (
            <ChevronsUpDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Type a place name…"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>
              {isLoading
                ? 'Loading places…'
                : trimmedQuery
                  ? 'Nothing in the tree by that name yet.'
                  : 'No places recorded yet — type a name to add one.'}
            </CommandEmpty>
            {matches.length > 0 && (
              <CommandGroup heading="In the tree">
                {matches.map(({ place, label }) => (
                  <CommandItem
                    key={place.handle}
                    value={place.handle}
                    onSelect={() =>
                      choose({ kind: 'existing', handle: place.handle, label })
                    }
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value?.kind === 'existing' && value.handle === place.handle
                          ? 'opacity-100'
                          : 'opacity-0'
                      )}
                    />
                    {label}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {trimmedQuery && !exactExists && (
              <CommandGroup heading="Not there yet?">
                <CommandItem
                  value={`__new__${trimmedQuery}`}
                  onSelect={() => choose({ kind: 'new', name: trimmedQuery })}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Record “{trimmedQuery}” as a new place
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
