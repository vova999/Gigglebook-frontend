/**
 * URL Editor Component
 * Add/edit/remove URLs
 */

'use client'

import * as React from 'react'
import { Plus, Trash2, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { Url } from '@/lib/schemas'
import { t } from '@/lib/i18n'

export interface UrlEditorProps {
  value?: Url[]
  onChange?: (urls: Url[]) => void
  label?: string
  disabled?: boolean
  className?: string
}

// Common URL types — stored in Gramps as written here, so the English
// value stays and only its label is translated.
const URL_TYPES = [
  'Web',
  'Email',
  'FTP',
  'Custom',
]

export function UrlEditor({
  value = [],
  onChange,
  label = t('URLs'),
  disabled,
  className,
}: UrlEditorProps) {
  const handleAdd = () => {
    const newUrl: Url = {
      _class: 'Url',
      type: 'Web',
      path: '',
    }
    onChange?.([...value, newUrl])
  }

  const handleRemove = (index: number) => {
    const newUrls = value.filter((_, i) => i !== index)
    onChange?.(newUrls)
  }

  const handleChange = (index: number, field: keyof Url, fieldValue: string | boolean) => {
    const newUrls = [...value]
    newUrls[index] = { ...newUrls[index], [field]: fieldValue }
    onChange?.(newUrls)
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between">
        {label && <Label>{label}</Label>}
        <Button type="button" variant="outline" size="sm" onClick={handleAdd} disabled={disabled}>
          <Plus className="mr-2 h-4 w-4" />
          {t('Add URL')}
        </Button>
      </div>

      {value.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('No URLs added.')}</p>
      ) : (
        <div className="space-y-2">
          {value.map((url, index) => (
            <div key={index} className="flex items-start gap-2 rounded-md border p-3">
              <div className="grid flex-1 gap-2">
                {/* Type and Path */}
                <div className="grid gap-2 sm:grid-cols-4">
                  <div className="space-y-1">
                    <Label htmlFor={`url-type-${index}`} className="text-xs">
                      {t('Type')}
                    </Label>
                    <Select
                      value={url.type}
                      onValueChange={(newValue) => handleChange(index, 'type', newValue)}
                      disabled={disabled}
                    >
                      <SelectTrigger id={`url-type-${index}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {URL_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {t(type)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1 sm:col-span-3">
                    <Label htmlFor={`url-path-${index}`} className="text-xs">
                      URL
                    </Label>
                    <div className="relative">
                      <Input
                        id={`url-path-${index}`}
                        value={url.path}
                        onChange={(e) => handleChange(index, 'path', e.target.value)}
                        placeholder="https://example.com or email@example.com"
                        disabled={disabled}
                        className="pr-10"
                      />
                      {url.path && (
                        <a
                          href={url.type === 'Email' ? `mailto:${url.path}` : url.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <Label htmlFor={`url-desc-${index}`} className="text-xs">
                    {t('Description')}
                  </Label>
                  <Input
                    id={`url-desc-${index}`}
                    value={url.desc || ''}
                    onChange={(e) => handleChange(index, 'desc', e.target.value)}
                    placeholder={t('Optional description...')}
                    disabled={disabled}
                  />
                </div>

                {/* Private checkbox */}
                <div className="flex items-center gap-2">
                  <input
                    id={`url-private-${index}`}
                    type="checkbox"
                    checked={url.private || false}
                    onChange={(e) => handleChange(index, 'private', e.target.checked)}
                    disabled={disabled}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <Label htmlFor={`url-private-${index}`} className="text-xs">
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
