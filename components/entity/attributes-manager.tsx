/**
 * Attributes Manager Component
 * Manage custom attributes on any entity
 */

'use client'

import * as React from 'react'
import { Plus, List, X, Edit } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { t } from '@/lib/i18n'

export interface Attribute {
  type: string
  value: string
}

export interface AttributesManagerProps {
  attributes: Attribute[]
  onAdd?: (attribute: Attribute) => void
  onRemove?: (index: number) => void
  onUpdate?: (index: number, attribute: Attribute) => void
  readOnly?: boolean
  className?: string
}

export function AttributesManager({
  attributes,
  onAdd,
  onRemove,
  onUpdate,
  readOnly = false,
  className,
}: AttributesManagerProps) {
  const [open, setOpen] = React.useState(false)
  const [editIndex, setEditIndex] = React.useState<number | null>(null)
  const [attributeType, setAttributeType] = React.useState('')
  const [attributeValue, setAttributeValue] = React.useState('')

  const handleAdd = () => {
    if (attributeType.trim() && attributeValue.trim() && onAdd) {
      onAdd({
        type: attributeType.trim(),
        value: attributeValue.trim(),
      })
      setAttributeType('')
      setAttributeValue('')
      setOpen(false)
    }
  }

  const handleEdit = (index: number) => {
    const attr = attributes[index]
    setEditIndex(index)
    setAttributeType(attr.type)
    setAttributeValue(attr.value)
    setOpen(true)
  }

  const handleUpdate = () => {
    if (editIndex !== null && attributeType.trim() && attributeValue.trim() && onUpdate) {
      onUpdate(editIndex, {
        type: attributeType.trim(),
        value: attributeValue.trim(),
      })
      setEditIndex(null)
      setAttributeType('')
      setAttributeValue('')
      setOpen(false)
    }
  }

  const handleCancel = () => {
    setEditIndex(null)
    setAttributeType('')
    setAttributeValue('')
    setOpen(false)
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <List className="h-5 w-5" />
            {t('Attributes')}
            {attributes.length > 0 && <Badge variant="secondary">{attributes.length}</Badge>}
          </CardTitle>
          {!readOnly && onAdd && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  {t('Add Attribute')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editIndex !== null ? t('Edit Attribute') : t('Add Attribute')}
                  </DialogTitle>
                  <DialogDescription>
                    {editIndex !== null
                      ? t('Update the attribute type and value')
                      : t('Add a custom attribute to this entity')}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="attr-type">{t('Type')}</Label>
                    <Input
                      id="attr-type"
                      placeholder={t('e.g., SSN, Phone, Email')}
                      value={attributeType}
                      onChange={(e) => setAttributeType(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="attr-value">{t('Value')}</Label>
                    <Input
                      id="attr-value"
                      placeholder={t('Enter value...')}
                      value={attributeValue}
                      onChange={(e) => setAttributeValue(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={handleCancel}>
                      {t('Cancel')}
                    </Button>
                    <Button
                      onClick={editIndex !== null ? handleUpdate : handleAdd}
                      disabled={!attributeType.trim() || !attributeValue.trim()}
                    >
                      {editIndex !== null ? t('Update') : t('Add')}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {attributes.length > 0 ? (
          <div className="space-y-2">
            {attributes.map((attr, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex-1">
                  <div className="font-medium text-sm">{attr.type}</div>
                  <div className="text-sm text-muted-foreground">{attr.value}</div>
                </div>
                {!readOnly && (
                  <div className="flex gap-1">
                    {onUpdate && (
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(index)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                    {onRemove && (
                      <Button variant="ghost" size="sm" onClick={() => onRemove(index)}>
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('No attributes defined')}</p>
        )}
      </CardContent>
    </Card>
  )
}
