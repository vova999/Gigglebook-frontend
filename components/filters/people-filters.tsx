'use client'

import { useState } from 'react'
import { Filter, Calendar, Users, Tag, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { GENDER_OPTIONS, genderLabel } from '@/lib/people/gender'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { t } from '@/lib/i18n'

export interface FilterValue {
  birthYearMin?: number
  birthYearMax?: number
  deathYearMin?: number
  deathYearMax?: number
  gender?: string
  hasEvents?: boolean
  hasMedia?: boolean
  hasNotes?: boolean
  hasCitations?: boolean
  tags?: string[]
}

interface PeopleFiltersProps {
  filters: FilterValue
  onFiltersChange: (filters: FilterValue) => void
  totalCount?: number
}

export function PeopleFilters({
  filters,
  onFiltersChange,
  totalCount
}: PeopleFiltersProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [tempFilters, setTempFilters] = useState<FilterValue>(filters)

  const activeFilterCount = Object.values(filters).filter(v =>
    v !== undefined && v !== '' && (Array.isArray(v) ? v.length > 0 : true)
  ).length

  const handleApply = () => {
    onFiltersChange(tempFilters)
    setIsOpen(false)
  }

  const handleReset = () => {
    setTempFilters({})
    onFiltersChange({})
  }

  const removeFilter = (key: keyof FilterValue) => {
    const newFilters = { ...filters }
    delete newFilters[key]
    onFiltersChange(newFilters)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              {t('Filters')}
              {activeFilterCount > 0 && (
                <Badge className="ml-2" variant="secondary">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-96" align="start">
            <div className="space-y-4">
              <div>
                <h4 className="font-medium leading-none">{t('Filters')}</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  {t('Narrow down the list of people')}
                </p>
              </div>

              <Accordion type="multiple" className="w-full">
                {/* Birth Year Filter */}
                <AccordionItem value="birth">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      {t('Birth year')}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="birth-min" className="text-xs">{t('From')}</Label>
                        <Input
                          id="birth-min"
                          type="number"
                          placeholder="1800"
                          value={tempFilters.birthYearMin || ''}
                          onChange={(e) => setTempFilters({
                            ...tempFilters,
                            birthYearMin: e.target.value ? parseInt(e.target.value) : undefined
                          })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="birth-max" className="text-xs">{t('To')}</Label>
                        <Input
                          id="birth-max"
                          type="number"
                          placeholder="2000"
                          value={tempFilters.birthYearMax || ''}
                          onChange={(e) => setTempFilters({
                            ...tempFilters,
                            birthYearMax: e.target.value ? parseInt(e.target.value) : undefined
                          })}
                        />
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                {/* Death Year Filter */}
                <AccordionItem value="death">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      {t('Death year')}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="death-min" className="text-xs">{t('From')}</Label>
                        <Input
                          id="death-min"
                          type="number"
                          placeholder="1800"
                          value={tempFilters.deathYearMin || ''}
                          onChange={(e) => setTempFilters({
                            ...tempFilters,
                            deathYearMin: e.target.value ? parseInt(e.target.value) : undefined
                          })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="death-max" className="text-xs">{t('To')}</Label>
                        <Input
                          id="death-max"
                          type="number"
                          placeholder="2000"
                          value={tempFilters.deathYearMax || ''}
                          onChange={(e) => setTempFilters({
                            ...tempFilters,
                            deathYearMax: e.target.value ? parseInt(e.target.value) : undefined
                          })}
                        />
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                {/* Properties Filter */}
                <AccordionItem value="properties">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      {t('Properties')}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="gender" className="text-xs">{t('Gender')}</Label>
                        <Select
                          value={tempFilters.gender || ''}
                          onValueChange={(value) => setTempFilters({
                            ...tempFilters,
                            gender: value || undefined
                          })}
                        >
                          <SelectTrigger id="gender">
                            <SelectValue placeholder={t('Any gender')} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">{t('Any gender')}</SelectItem>
                            {/* Gramps codes — 0 is female, 2 is unknown. */}
                            {GENDER_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={String(option.value)}>
                                {t(option.label)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                {/* Associations Filter */}
                <AccordionItem value="associations">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      {t('Associations')}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={tempFilters.hasEvents || false}
                          onChange={(e) => setTempFilters({
                            ...tempFilters,
                            hasEvents: e.target.checked || undefined
                          })}
                        />
                        <span className="text-sm">{t('Has events')}</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={tempFilters.hasMedia || false}
                          onChange={(e) => setTempFilters({
                            ...tempFilters,
                            hasMedia: e.target.checked || undefined
                          })}
                        />
                        <span className="text-sm">{t('Has media')}</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={tempFilters.hasNotes || false}
                          onChange={(e) => setTempFilters({
                            ...tempFilters,
                            hasNotes: e.target.checked || undefined
                          })}
                        />
                        <span className="text-sm">{t('Has notes')}</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={tempFilters.hasCitations || false}
                          onChange={(e) => setTempFilters({
                            ...tempFilters,
                            hasCitations: e.target.checked || undefined
                          })}
                        />
                        <span className="text-sm">{t('Has citations')}</span>
                      </label>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                {/* Tags Filter */}
                <AccordionItem value="tags">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4" />
                      {t('Tags')}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="text-sm text-muted-foreground">
                      {t('Tag filtering will be available when tags are loaded')}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>

              <div className="flex justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                >
                  {t('Reset')}
                </Button>
                <Button size="sm" onClick={handleApply}>
                  {t('Apply Filters')}
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {totalCount !== undefined && (
          <span className="text-sm text-muted-foreground">
            {t('{n} results', { n: totalCount })}
          </span>
        )}
      </div>

      {/* Active filters display */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.birthYearMin && (
            <Badge variant="secondary" className="gap-1">
              {t('Birth from')} {filters.birthYearMin}
              <button onClick={() => removeFilter('birthYearMin')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.birthYearMax && (
            <Badge variant="secondary" className="gap-1">
              {t('Birth to')} {filters.birthYearMax}
              <button onClick={() => removeFilter('birthYearMax')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.deathYearMin && (
            <Badge variant="secondary" className="gap-1">
              {t('Death from')} {filters.deathYearMin}
              <button onClick={() => removeFilter('deathYearMin')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.deathYearMax && (
            <Badge variant="secondary" className="gap-1">
              {t('Death to')} {filters.deathYearMax}
              <button onClick={() => removeFilter('deathYearMax')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.gender && (
            <Badge variant="secondary" className="gap-1">
              {t('Gender:')} {genderLabel(Number(filters.gender))}
              <button onClick={() => removeFilter('gender')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.hasEvents && (
            <Badge variant="secondary" className="gap-1">
              {t('Has events')}
              <button onClick={() => removeFilter('hasEvents')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.hasMedia && (
            <Badge variant="secondary" className="gap-1">
              {t('Has media')}
              <button onClick={() => removeFilter('hasMedia')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.hasNotes && (
            <Badge variant="secondary" className="gap-1">
              {t('Has notes')}
              <button onClick={() => removeFilter('hasNotes')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.hasCitations && (
            <Badge variant="secondary" className="gap-1">
              {t('Has citations')}
              <button onClick={() => removeFilter('hasCitations')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>
      )}
    </div>
  )
}