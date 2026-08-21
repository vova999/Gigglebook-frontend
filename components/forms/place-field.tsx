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
 *
 * Two details exist to make REUSE beat retyping:
 *  - rows are labelled by `placeTitle` ("Madison, WI, USA"), because a real
 *    tree is full of duplicate bare names — eight rows all reading "Madison"
 *    can't be told apart, so the rational move was always to mint a ninth;
 *  - `pendingNew` carries names given to new places elsewhere in the SAME
 *    form (the birth field's brand-new "Hanoi"), offered under "New in this
 *    form" before anything is saved — the writers collapse same-named new
 *    places into one row, so choosing one is exact reuse.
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
import { placeLabel, placeTitle, placeType } from '@/lib/api/places'
import { t } from '@/lib/i18n'

// Re-exported so existing importers keep working; the helper itself now lives
// with the rest of the place accessors in lib/api/places.
export { placeLabel }

export interface PlaceFieldProps {
  value?: PlaceValue
  onChange: (value: PlaceValue | undefined) => void
  disabled?: boolean
  placeholder?: string
  className?: string
  /**
   * Names given to brand-new places in OTHER fields of the same form, so
   * this field can offer them before anything reaches the server. Selecting
   * one yields the same `{kind: 'new'}` value the other field holds; the
   * writers dedupe same-named new places into a single row.
   */
  pendingNew?: string[]
}

export function PlaceField({
  value,
  onChange,
  disabled,
  placeholder = t('Where?'),
  className,
  pendingNew,
}: PlaceFieldProps) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const { data: places = [], isLoading } = usePlaces()

  const trimmedQuery = query.trim()
  const q = trimmedQuery.toLocaleLowerCase()

  const { matches, exactExists } = React.useMemo(() => {
    // Labelled by full title, searched by title AND bare name — the title
    // usually starts with the name, but hand-written rows can differ.
    const named = places.map((place) => ({
      place,
      label: placeTitle(place),
      bare: placeLabel(place),
    }))
    const matches = (
      q
        ? named.filter(
            ({ label, bare }) =>
              label.toLocaleLowerCase().includes(q) || bare.toLocaleLowerCase().includes(q)
          )
        : named
    ).slice(0, 25)
    // Offer "record as new" unless something in the tree already has exactly
    // this name — picking the existing row is almost always what's meant.
    // Checked against every row, not the shown 25: the display cap must not
    // reopen "record as new" for a name the tree already holds.
    const exactExists =
      !!q &&
      named.some(
        ({ label, bare }) => label.toLocaleLowerCase() === q || bare.toLocaleLowerCase() === q
      )
    return { matches, exactExists }
  }, [places, q])

  // The other fields' unsaved new places, narrowed by the query. Deduped by
  // case-insensitive name the same way the writers dedupe the rows.
  const pendingMatches = React.useMemo(() => {
    const seen = new Set<string>()
    const list: string[] = []
    for (const raw of pendingNew ?? []) {
      const name = raw.trim()
      if (!name) continue
      const key = name.toLocaleLowerCase()
      if (seen.has(key) || (q && !key.includes(q))) continue
      seen.add(key)
      list.push(name)
    }
    return list
  }, [pendingNew, q])

  // A pending row IS "record this name as new" — don't show both.
  const pendingExact = pendingMatches.some((name) => name.toLocaleLowerCase() === q)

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
              {t('new place')}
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
            placeholder={t('Type a place name…')}
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>
              {isLoading
                ? t('Loading places…')
                : trimmedQuery
                  ? t('Nothing in the tree by that name yet.')
                  : t('No places recorded yet — type a name to add one.')}
            </CommandEmpty>
            {pendingMatches.length > 0 && (
              <CommandGroup heading={t('New in this form')}>
                {pendingMatches.map((name) => (
                  <CommandItem
                    key={`__pending__${name}`}
                    value={`__pending__${name}`}
                    onSelect={() => choose({ kind: 'new', name })}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value?.kind === 'new' && value.name === name
                          ? 'opacity-100'
                          : 'opacity-0'
                      )}
                    />
                    <span className="truncate">{name}</span>
                    <span className="ml-auto shrink-0 pl-3 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      {t('new place')}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {matches.length > 0 && (
              <CommandGroup heading={t('In the tree')}>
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
                    <span className="truncate">{label}</span>
                    {placeType(place) && (
                      <span className="ml-auto shrink-0 pl-3 text-xs text-muted-foreground">
                        {placeType(place)}
                      </span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {trimmedQuery && !exactExists && !pendingExact && (
              <CommandGroup heading={t('Not there yet?')}>
                <CommandItem
                  value={`__new__${trimmedQuery}`}
                  onSelect={() => choose({ kind: 'new', name: trimmedQuery })}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {t('Record “{name}” as a new place', { name: trimmedQuery })}
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
