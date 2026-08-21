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
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import type { TreeSettings } from '@/components/charts/base/types'
import { t } from '@/lib/i18n'

const STORAGE_KEY = 'treeSettings'

export const DEFAULT_TREE_SETTINGS: TreeSettings = {
  maxDegreeOfSeparation: 2,
  ancestorGenerations: 3,
  descendantGenerations: 3,
  includeMaternalDescendants: true,
  pedigreeOrientation: 'horizontal',
  fanGenerations: 4,
  nameDisplayFormat: 'surname-first',
}

// Merge saved settings over defaults so newly added keys pick up their default.
export function getTreeSettings(): TreeSettings {
  if (typeof window === 'undefined') return DEFAULT_TREE_SETTINGS
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return { ...DEFAULT_TREE_SETTINGS, ...JSON.parse(saved) }
  } catch (error) {
    console.error('Failed to parse tree settings:', error)
  }
  return DEFAULT_TREE_SETTINGS
}

export function saveTreeSettings(settings: TreeSettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}

interface TreeSettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeView: string
  settings: TreeSettings
  onSettingsChange: (settings: TreeSettings) => void
}

export function TreeSettingsDialog({
  open,
  onOpenChange,
  activeView,
  settings,
  onSettingsChange,
}: TreeSettingsDialogProps) {
  // Draft edits live here; Save persists them, Cancel/close discards them.
  const [draft, setDraft] = useState<TreeSettings>(settings)

  useEffect(() => {
    if (open) setDraft(settings)
  }, [open, settings])

  const handleSave = () => {
    saveTreeSettings(draft)
    onSettingsChange(draft)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t('Tree Settings')}</DialogTitle>
          <DialogDescription>
            {t('Configure how the family tree is displayed')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Generations shown above & below (for relationship view) */}
          {activeView === 'relationship' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="generations">
                  {t('Generations shown')}
                </Label>
                <span className="text-sm text-muted-foreground">
                  {draft.maxDegreeOfSeparation}
                </span>
              </div>
              <Slider
                id="generations"
                min={1}
                max={5}
                step={1}
                value={[draft.maxDegreeOfSeparation]}
                onValueChange={([value]) =>
                  setDraft({ ...draft, maxDegreeOfSeparation: value ?? 1 })
                }
              />
              <p className="text-xs text-muted-foreground">
                {t('How many generations of ancestors and descendants to show around the focus person. Includes your siblings, cousins, aunts/uncles and their families — but not in-law families.')}
              </p>
            </div>
          )}

          {/* Generations back (for ancestors view) */}
          {activeView === 'ancestor' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="ancestor-generations">
                  {t('Generations back')}
                </Label>
                <span className="text-sm text-muted-foreground">
                  {draft.ancestorGenerations}
                </span>
              </div>
              <Slider
                id="ancestor-generations"
                min={2}
                max={5}
                step={1}
                value={[draft.ancestorGenerations]}
                onValueChange={([value]) =>
                  setDraft({ ...draft, ancestorGenerations: value ?? 3 })
                }
              />
              <p className="text-xs text-muted-foreground">
                {t('How many generations of direct ancestors the pedigree reaches back — parents, grandparents, and beyond.')}
              </p>
            </div>
          )}

          {/* Generations down + maternal line (for descendants view) */}
          {activeView === 'descendant' && (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="descendant-generations">
                    {t('Generations down')}
                  </Label>
                  <span className="text-sm text-muted-foreground">
                    {draft.descendantGenerations}
                  </span>
                </div>
                <Slider
                  id="descendant-generations"
                  min={2}
                  max={5}
                  step={1}
                  value={[draft.descendantGenerations]}
                  onValueChange={([value]) =>
                    setDraft({ ...draft, descendantGenerations: value ?? 3 })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {t('How many generations of descendants the pedigree follows down — children, grandchildren, and beyond.')}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-maternal"
                    checked={draft.includeMaternalDescendants}
                    onCheckedChange={(checked) =>
                      setDraft({ ...draft, includeMaternalDescendants: checked === true })
                    }
                  />
                  <Label htmlFor="include-maternal">
                    {t("Include daughters' children (cháu ngoại)")}
                  </Label>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("When off, the tree follows sons' lines only — daughters appear, but their children are not shown (the traditional gia phả convention).")}
                </p>
              </div>
            </>
          )}

          {/* Orientation (for the ancestors/descendants pedigrees) */}
          {(activeView === 'ancestor' || activeView === 'descendant') && (
            <div className="space-y-2">
              <Label>{t('Chart Orientation')}</Label>
              <RadioGroup
                value={draft.pedigreeOrientation}
                onValueChange={(value: 'horizontal' | 'vertical') =>
                  setDraft({ ...draft, pedigreeOrientation: value })
                }
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="horizontal" id="orientation-horizontal" />
                  <Label htmlFor="orientation-horizontal">
                    {t('Horizontal — generations flow left to right')}
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="vertical" id="orientation-vertical" />
                  <Label htmlFor="orientation-vertical">
                    {t('Vertical — ancestors above, descendants below')}
                  </Label>
                </div>
              </RadioGroup>
              <p className="text-xs text-muted-foreground">
                {t('Applies to both the Ancestors and Descendants charts.')}
              </p>
            </div>
          )}

          {/* Ancestor rings (for fan view) */}
          {activeView === 'fan' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="fan-generations">
                  {t('Ancestor generations')}
                </Label>
                <span className="text-sm text-muted-foreground">
                  {draft.fanGenerations}
                </span>
              </div>
              <Slider
                id="fan-generations"
                min={2}
                max={5}
                step={1}
                value={[draft.fanGenerations]}
                onValueChange={([value]) =>
                  setDraft({ ...draft, fanGenerations: value ?? 4 })
                }
              />
              <p className="text-xs text-muted-foreground">
                {t('How many rings of ancestors the fan reaches back — parents, grandparents, and beyond.')}
              </p>
            </div>
          )}

          {/* Name Display Format */}
          <div className="space-y-2">
            <Label>{t('Name Display Format')}</Label>
            <RadioGroup
              value={draft.nameDisplayFormat}
              onValueChange={(value: 'surname-first' | 'given-first') =>
                setDraft({ ...draft, nameDisplayFormat: value })
              }
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="surname-first" id="surname-first" />
                <Label htmlFor="surname-first">
                  {t('Surname, then given name')}
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="given-first" id="given-first" />
                <Label htmlFor="given-first">
                  {t('Given name, then surname')}
                </Label>
              </div>
            </RadioGroup>
          </div>
        </div>

        <div className="flex justify-between">
          <Button variant="outline" onClick={() => setDraft(DEFAULT_TREE_SETTINGS)}>
            {t('Reset to Defaults')}
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t('Cancel')}
            </Button>
            <Button onClick={handleSave}>{t('Save Settings')}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
