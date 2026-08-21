/**
 * Attribute Editor Component
 * Add/edit/remove attributes (key-value pairs)
 */

'use client'

import * as React from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { Attribute } from '@/lib/schemas'
import { t } from '@/lib/i18n'

export interface AttributeEditorProps {
  value?: Attribute[]
  onChange?: (attributes: Attribute[]) => void
  label?: string
  disabled?: boolean
  className?: string
}

// Common attribute types. These are Gramps values as well as labels: the
// value goes to the server in English, and only the label is translated.
const COMMON_ATTRIBUTE_TYPES = [
  'Description',
  'Cause',
  'Age',
  'Father Age',
  'Mother Age',
  'Witness',
  'Time',
  'Custom',
]

export function AttributeEditor({
  value = [],
  onChange,
  label = t('Attributes'),
  disabled,
  className,
}: AttributeEditorProps) {
  const handleAdd = () => {
    const newAttribute: Attribute = {
      _class: 'Attribute',
      type: 'Custom',
      value: '',
    }
    onChange?.([...value, newAttribute])
  }

  const handleRemove = (index: number) => {
    const newAttributes = value.filter((_, i) => i !== index)
    onChange?.(newAttributes)
  }

  const handleTypeChange = (index: number, type: string) => {
    const newAttributes = [...value]
    newAttributes[index] = { ...newAttributes[index], type }
    onChange?.(newAttributes)
  }

  const handleValueChange = (index: number, newValue: string) => {
    const newAttributes = [...value]
    newAttributes[index] = { ...newAttributes[index], value: newValue }
    onChange?.(newAttributes)
  }

  const handlePrivateChange = (index: number, isPrivate: boolean) => {
    const newAttributes = [...value]
    newAttributes[index] = { ...newAttributes[index], private: isPrivate }
    onChange?.(newAttributes)
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between">
        {label && <Label>{label}</Label>}
        <Button type="button" variant="outline" size="sm" onClick={handleAdd} disabled={disabled}>
          <Plus className="mr-2 h-4 w-4" />
          {t('Add Attribute')}
        </Button>
      </div>

      {value.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('No attributes added.')}</p>
      ) : (
        <div className="space-y-2">
          {value.map((attribute, index) => (
            <div key={index} className="flex items-start gap-2 rounded-md border p-3">
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                {/* Type selector */}
                <div className="space-y-1">
                  <Label htmlFor={`attr-type-${index}`} className="text-xs">
                    {t('Type')}
                  </Label>
                  <Select
                    value={attribute.type}
                    onValueChange={(newValue) => handleTypeChange(index, newValue)}
                    disabled={disabled}
                  >
                    <SelectTrigger id={`attr-type-${index}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COMMON_ATTRIBUTE_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {t(type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Value input */}
                <div className="space-y-1">
                  <Label htmlFor={`attr-value-${index}`} className="text-xs">
                    {t('Value')}
                  </Label>
                  <Input
                    id={`attr-value-${index}`}
                    value={attribute.value}
                    onChange={(e) => handleValueChange(index, e.target.value)}
                    placeholder={t('Enter value...')}
                    disabled={disabled}
                  />
                </div>

                {/* Private checkbox */}
                <div className="flex items-center gap-2">
                  <input
                    id={`attr-private-${index}`}
                    type="checkbox"
                    checked={attribute.private || false}
                    onChange={(e) => handlePrivateChange(index, e.target.checked)}
                    disabled={disabled}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <Label htmlFor={`attr-private-${index}`} className="text-xs">
                    {t('Private')}
                  </Label>
                </div>
              </div>

              {/* Remove button */}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleRemove(index)}
                disabled={disabled}
                className="shrink-0"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
