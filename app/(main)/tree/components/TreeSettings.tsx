'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface TreeSettings {
  maxAncestorGenerations: number
  maxDescendantGenerations: number
  maxDegreeOfSeparation: number
  maxImagesDisplayed: number
  nameDisplayFormat: 'surname-first' | 'given-first'
  fanChartColorScheme: 'events' | 'notes' | 'birth' | 'death' | 'age' | 'surname' | 'religion' | 'frequency'
}

interface TreeSettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeView: string
}

export function TreeSettingsDialog({
  open,
  onOpenChange,
  activeView,
}: TreeSettingsDialogProps) {
  const [settings, setSettings] = useState<TreeSettings>({
    maxAncestorGenerations: 3,
    maxDescendantGenerations: 1,
    maxDegreeOfSeparation: 2,
    maxImagesDisplayed: 50,
    nameDisplayFormat: 'surname-first',
    fanChartColorScheme: 'events',
  })

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('treeSettings')
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings))
      } catch (error) {
        console.error('Failed to parse tree settings:', error)
      }
    }
  }, [])

  const handleSave = () => {
    localStorage.setItem('treeSettings', JSON.stringify(settings))
    onOpenChange(false)
  }

  const handleReset = () => {
    const defaultSettings: TreeSettings = {
      maxAncestorGenerations: 3,
      maxDescendantGenerations: 1,
      maxDegreeOfSeparation: 2,
      maxImagesDisplayed: 50,
      nameDisplayFormat: 'surname-first',
      fanChartColorScheme: 'events',
    }
    setSettings(defaultSettings)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Tree Settings</DialogTitle>
          <DialogDescription>
            Configure how the family tree is displayed
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Ancestor Generations (for ancestor, hourglass views) */}
          {['ancestor', 'hourglass'].includes(activeView) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="ancestor-gen">
                  Max Ancestor Generations
                </Label>
                <span className="text-sm text-muted-foreground">
                  {settings.maxAncestorGenerations}
                </span>
              </div>
              <Slider
                id="ancestor-gen"
                min={1}
                max={10}
                step={1}
                value={[settings.maxAncestorGenerations]}
                onValueChange={([value]) =>
                  setSettings({ ...settings, maxAncestorGenerations: value })
                }
              />
            </div>
          )}

          {/* Descendant Generations (for descendant, hourglass views) */}
          {['descendant', 'hourglass'].includes(activeView) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="descendant-gen">
                  Max Descendant Generations
                </Label>
                <span className="text-sm text-muted-foreground">
                  {settings.maxDescendantGenerations}
                </span>
              </div>
              <Slider
                id="descendant-gen"
                min={1}
                max={10}
                step={1}
                value={[settings.maxDescendantGenerations]}
                onValueChange={([value]) =>
                  setSettings({ ...settings, maxDescendantGenerations: value })
                }
              />
            </div>
          )}

          {/* Degree of Separation (for relationship view) */}
          {activeView === 'relationship' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="degree-sep">
                  Max Degree of Separation
                </Label>
                <span className="text-sm text-muted-foreground">
                  {settings.maxDegreeOfSeparation}
                </span>
              </div>
              <Slider
                id="degree-sep"
                min={1}
                max={5}
                step={1}
                value={[settings.maxDegreeOfSeparation]}
                onValueChange={([value]) =>
                  setSettings({ ...settings, maxDegreeOfSeparation: value })
                }
              />
            </div>
          )}

          {/* Max Images */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="max-images">
                Max Images Displayed
              </Label>
              <span className="text-sm text-muted-foreground">
                {settings.maxImagesDisplayed}
              </span>
            </div>
            <Slider
              id="max-images"
              min={0}
              max={200}
              step={10}
              value={[settings.maxImagesDisplayed]}
              onValueChange={([value]) =>
                setSettings({ ...settings, maxImagesDisplayed: value })
              }
            />
            <p className="text-xs text-muted-foreground">
              Limit images for better performance
            </p>
          </div>

          {/* Name Display Format */}
          <div className="space-y-2">
            <Label>Name Display Format</Label>
            <RadioGroup
              value={settings.nameDisplayFormat}
              onValueChange={(value: 'surname-first' | 'given-first') =>
                setSettings({ ...settings, nameDisplayFormat: value })
              }
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="surname-first" id="surname-first" />
                <Label htmlFor="surname-first">
                  Surname, then given name
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="given-first" id="given-first" />
                <Label htmlFor="given-first">
                  Given name, then surname
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Fan Chart Color Scheme */}
          {activeView === 'fan' && (
            <div className="space-y-2">
              <Label htmlFor="color-scheme">Color Scheme</Label>
              <Select
                value={settings.fanChartColorScheme}
                onValueChange={(value: TreeSettings['fanChartColorScheme']) =>
                  setSettings({ ...settings, fanChartColorScheme: value })
                }
              >
                <SelectTrigger id="color-scheme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="events">Number of events</SelectItem>
                  <SelectItem value="notes">Number of notes</SelectItem>
                  <SelectItem value="birth">Birth year</SelectItem>
                  <SelectItem value="death">Death year</SelectItem>
                  <SelectItem value="age">Age</SelectItem>
                  <SelectItem value="surname">Surname</SelectItem>
                  <SelectItem value="religion">Religion</SelectItem>
                  <SelectItem value="frequency">Ancestor frequency</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="flex justify-between">
          <Button variant="outline" onClick={handleReset}>
            Reset to Defaults
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save Settings</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Export settings getter for use in tree components
export function getTreeSettings(): TreeSettings {
  const savedSettings = localStorage.getItem('treeSettings')
  if (savedSettings) {
    try {
      return JSON.parse(savedSettings)
    } catch (error) {
      console.error('Failed to parse tree settings:', error)
    }
  }

  // Return defaults
  return {
    maxAncestorGenerations: 3,
    maxDescendantGenerations: 1,
    maxDegreeOfSeparation: 2,
    maxImagesDisplayed: 50,
    nameDisplayFormat: 'surname-first',
    fanChartColorScheme: 'events',
  }
}