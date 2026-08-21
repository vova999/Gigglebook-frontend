/**
 * Person Selector Component
 * Search and select a person with autocomplete
 */

'use client'

import * as React from 'react'
import { Check, ChevronsUpDown, Search, User, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { usePeople } from '@/hooks/use-people'
import type { Person } from '@/types/models'
import { t } from '@/lib/i18n'

export interface PersonSelectorProps {
  value?: string // Person handle or gramps_id
  onChange?: (value: string | undefined) => void
  label?: string
  placeholder?: string
  disabled?: boolean
  className?: string
  excludeHandles?: string[] // Exclude certain people from selection
  useGrampsId?: boolean // Return gramps_id instead of handle (matches gramps-web)
}

export function PersonSelector({
  value,
  onChange,
  label = t('Select Person'),
  placeholder = t('Search people...'),
  disabled,
  className,
  excludeHandles = [],
  useGrampsId = false,
}: PersonSelectorProps) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')

  // Fetch people from API - fetch all people with profile data
  // Everyone, deliberately: the search below filters this list in the
  // browser, so anyone missing from it is unfindable in the picker.
  const { data: allPeople = [], isLoading } = usePeople()
  const people = React.useMemo(() => {
    if (!Array.isArray(allPeople)) return []
    return allPeople.filter((p) => p && p.handle && !excludeHandles.includes(p.handle))
  }, [allPeople, excludeHandles])

  // Filter people based on search
  const filteredPeople = React.useMemo(() => {
    if (!searchQuery) return people

    const query = searchQuery.toLowerCase()
    return people.filter((person: any) => {
      // Handle API structure where names are in primary_name
      const givenName = person.name_given ||
                        person.primary_name?.first_name ||
                        person.profile?.name_given ||
                        ''
      const surname = person.name_surname ||
                      person.primary_name?.surname_list?.[0]?.surname ||
                      person.profile?.name_surname ||
                      ''
      const fullName = `${givenName} ${surname}`.toLowerCase()
      const grampsId = (person.gramps_id || '').toLowerCase()
      return fullName.includes(query) || grampsId.includes(query)
    })
  }, [searchQuery, people])

  // Find selected person (by handle or gramps_id depending on mode)
  const selectedPerson = people.find((p) =>
    useGrampsId ? p.gramps_id === value : p.handle === value
  )

  const handleSelect = (person: any) => {
    const personValue = useGrampsId ? person.gramps_id : person.handle
    console.log('Selecting person:', personValue)
    if (value === personValue) {
      onChange?.(undefined) // Deselect
    } else {
      onChange?.(personValue)
    }
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.(undefined)
  }

  return (
    <div className={cn('space-y-2', className)}>
      {label && <Label>{label}</Label>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="w-full justify-between"
          >
            {selectedPerson ? (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span>
                  {selectedPerson.name_given ||
                   selectedPerson.primary_name?.first_name ||
                   selectedPerson.profile?.name_given ||
                   t('Unknown')}{' '}
                  {selectedPerson.name_surname ||
                   selectedPerson.primary_name?.surname_list?.[0]?.surname ||
                   selectedPerson.profile?.name_surname ||
                   ''}
                </span>
                <span className="text-xs text-muted-foreground">({selectedPerson.gramps_id})</span>
              </div>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <div className="flex items-center gap-1">
              {selectedPerson && !disabled && (
                <X
                  className="h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
                  onClick={handleClear}
                />
              )}
              <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
            </div>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
          <Command shouldFilter={false}>
            <div className="flex items-center border-b px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
              <Input
                placeholder={placeholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-0 focus-visible:ring-0"
              />
            </div>
            <CommandList>
              {isLoading ? (
                <div className="py-6 text-center text-sm text-muted-foreground">{t('Loading people...')}</div>
              ) : filteredPeople.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">{t('No people found.')}</div>
              ) : null}
              <CommandGroup>
                {filteredPeople.map((person) => {
                  const personName = `${person.name_given || person.primary_name?.first_name || person.profile?.name_given || t('Unknown')} ${person.name_surname || person.primary_name?.surname_list?.[0]?.surname || person.profile?.name_surname || ''}`.trim()
                  const personValue = useGrampsId ? person.gramps_id : person.handle
                  const isSelected = value === personValue
                  // Set value to searchable string so cmdk doesn't mark it as disabled
                  // Include name and gramps_id so it matches user's search query
                  const searchableValue = `${personName} ${person.gramps_id} ${person.handle}`.toLowerCase()

                  return (
                    <CommandItem
                      key={person.handle}
                      value={searchableValue}
                      onSelect={() => handleSelect(person)}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          isSelected ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      <div className="flex flex-1 items-center justify-between">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div className="font-medium">{personName}</div>
                            <div className="text-xs text-muted-foreground">{person.gramps_id}</div>
                          </div>
                        </div>
                        {(person.birth || person.profile?.birth) && (
                          <div className="text-xs text-muted-foreground">
                            {t('b. {year}', {
                              year:
                                person.profile?.birth?.date ||
                                person.birth?.date?.dateval?.[0] ||
                                '~',
                            })}
                          </div>
                        )}
                      </div>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}
