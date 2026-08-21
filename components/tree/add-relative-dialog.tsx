'use client'

/**
 * The form behind an "Add son" (or brother, or mother…) ghost card.
 *
 * It asks for what a tree card can show: a name, a gender when the
 * relationship doesn't already imply one, birth, and — when they have passed —
 * death. Only when the tree is genuinely ambiguous does it also ask which
 * partner a child belongs to. Everything deeper (other names, notes, photos)
 * is a considered edit on the person's own page — and "Add & open full
 * profile" goes straight there.
 */

import * as React from 'react'
import { Loader2, TriangleAlert } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  FuzzyDateField,
  emptyFuzzyDate,
  lifeEventFrom,
  type FuzzyDateValue,
} from '@/components/forms/fuzzy-date-field'
import { PlaceField } from '@/components/forms/place-field'
import { applyAddPlan, type CreatedPerson } from '@/lib/api/tree-edit'
import type { PlaceValue } from '@/lib/api/person-create'
import {
  AmbiguousFamilyError,
  anchorFromPerson,
  childFamilies,
  oppositeOf,
  planAddRelative,
  relativeKin,
  relativeLabel,
  type FamilyLink,
  type RelativeKind,
} from '@/lib/tree/add-relative'
import { FEMALE, MALE, UNKNOWN, type GenderCode } from '@/lib/people/gender'
import type { PersonNode } from '@/components/charts/base/types'
import { t } from '@/lib/i18n'

export interface AddRelativeRequest {
  anchor: PersonNode
  kind: RelativeKind
  /** Resolves a handle the chart has loaded to a display name. */
  nameOf?: (handle: string) => string
}

interface AddRelativeDialogProps {
  request: AddRelativeRequest | null
  onOpenChange: (open: boolean) => void
  /** Called once the person exists and is linked. */
  onAdded: (created: CreatedPerson, options: { openEditor: boolean }) => void
}

const personName = (person: PersonNode): string => {
  const given = person.profile?.name_given || person.primary_name?.first_name || ''
  const surname =
    person.profile?.name_surname || person.primary_name?.surname_list?.[0]?.surname || ''
  return [surname, given].filter(Boolean).join(' ') || person.gramps_id
}

/**
 * A child usually keeps the father's surname and a sibling shares it, so the
 * surname is offered pre-filled — typed once for a whole generation, and
 * still editable for the families where that isn't the custom.
 */
const inheritedSurname = (person: PersonNode, kind: RelativeKind): string => {
  if (kind === 'partner') return ''
  return person.profile?.name_surname || person.primary_name?.surname_list?.[0]?.surname || ''
}

export function AddRelativeDialog({ request, onOpenChange, onAdded }: AddRelativeDialogProps) {
  const [given, setGiven] = React.useState('')
  const [surname, setSurname] = React.useState('')
  const [nickname, setNickname] = React.useState('')
  // Only a partner and an open "child" slot leave gender to the form; every
  // other kind implies it.
  const [gender, setGender] = React.useState<GenderCode>(UNKNOWN)
  const [birthDate, setBirthDate] = React.useState<FuzzyDateValue>(emptyFuzzyDate)
  const [birthPlace, setBirthPlace] = React.useState<PlaceValue | undefined>()
  const [deceased, setDeceased] = React.useState(false)
  const [deathDate, setDeathDate] = React.useState<FuzzyDateValue>(emptyFuzzyDate)
  const [deathPlace, setDeathPlace] = React.useState<PlaceValue | undefined>()
  const [familyHandle, setFamilyHandle] = React.useState<string | undefined>()
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const anchor = request ? anchorFromPerson(request.anchor) : null
  const kind = request?.kind
  // Only ask which family when the answer genuinely changes where the child
  // lands: one family (or none) needs no question.
  const families: FamilyLink[] =
    anchor && (kind === 'son' || kind === 'daughter' || kind === 'child')
      ? childFamilies(anchor)
      : []
  const mustChooseFamily = families.length > 1

  React.useEffect(() => {
    if (!request) return
    setGiven('')
    setSurname(inheritedSurname(request.anchor, request.kind))
    setNickname('')
    setGender(request.kind === 'partner' ? oppositeOf(request.anchor.gender) : UNKNOWN)
    setBirthDate(emptyFuzzyDate)
    setBirthPlace(undefined)
    setDeceased(false)
    setDeathDate(emptyFuzzyDate)
    setDeathPlace(undefined)
    setFamilyHandle(undefined)
    setError(null)
    setSaving(false)
  }, [request])

  if (!request || !anchor || !kind) return null

  const submit = async (openEditor: boolean) => {
    if (saving) return
    if (!given.trim() && !surname.trim()) {
      setError(t('Please give them a name.'))
      return
    }
    if (mustChooseFamily && !familyHandle) {
      setError(t('Please choose which family this child belongs to.'))
      return
    }
    setSaving(true)
    setError(null)
    try {
      const plan = planAddRelative(anchor, kind, { familyHandle, gender })
      const created = await applyAddPlan(plan, {
        given,
        surname,
        nickname,
        birth: lifeEventFrom(birthDate, birthPlace),
        death: deceased ? lifeEventFrom(deathDate, deathPlace) : undefined,
      })
      onAdded(created, { openEditor })
      onOpenChange(false)
    } catch (err) {
      if (err instanceof AmbiguousFamilyError) {
        setError(t('Please choose which family this child belongs to.'))
      } else {
        setError(err instanceof Error ? err.message : t('Could not add this person.'))
      }
      setSaving(false)
    }
  }

  const anchorName = personName(request.anchor)
  const showGender = kind === 'partner' || kind === 'child'

  return (
    <Dialog open onOpenChange={(open) => !saving && onOpenChange(open)}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{relativeLabel(kind)}</DialogTitle>
          <DialogDescription>
            {kind === 'partner'
              ? t('A {kin} of {name} — wife, husband, or the person they share a life with.', {
                  kin: relativeKin(kind),
                  name: anchorName,
                })
              : t(
                  'The {kin} of {name}. A name is enough — record what else is known, or add it later.',
                  { kin: relativeKin(kind), name: anchorName }
                )}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            submit(false)
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="add-surname">{t('Surname')}</Label>
              <Input
                id="add-surname"
                value={surname}
                onChange={(e) => setSurname(e.target.value)}
                placeholder={t('Nguyễn')}
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-given">{t('Given name')}</Label>
              <Input
                id="add-given"
                value={given}
                onChange={(e) => setGiven(e.target.value)}
                placeholder={t('Ngọc Tú')}
                autoComplete="off"
                autoFocus
              />
            </div>
            <div className={showGender ? 'space-y-2' : 'col-span-2 space-y-2'}>
              <Label htmlFor="add-nickname">{t('Nickname')}</Label>
              <Input
                id="add-nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t('Bé Tư')}
                autoComplete="off"
              />
            </div>
            {showGender && (
              <div className="space-y-2">
                <Label>{t('Gender')}</Label>
                <div className="flex gap-2">
                  {([MALE, FEMALE, UNKNOWN] as GenderCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setGender(code)}
                      className={`flex-1 rounded-md border px-3 py-2 text-sm transition-colors ${
                        gender === code
                          ? 'border-transparent bg-neutral-900 text-white'
                          : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      {code === MALE ? t('Male') : code === FEMALE ? t('Female') : t('Unknown')}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 border-t pt-4">
            <Label>{t('Birth')}</Label>
            <FuzzyDateField
              idPrefix="add-birth"
              value={birthDate}
              onChange={setBirthDate}
              disabled={saving}
            />
            <PlaceField
              value={birthPlace}
              onChange={setBirthPlace}
              disabled={saving}
              placeholder={t('Where were they born?')}
              // A new place named in the death field is offered for reuse.
              pendingNew={deceased && deathPlace?.kind === 'new' ? [deathPlace.name] : undefined}
            />
          </div>

          <div className="space-y-3 border-t pt-4">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={deceased}
                onCheckedChange={(checked) => setDeceased(checked === true)}
                disabled={saving}
              />
              {t('They have passed away')}
            </label>
            {deceased && (
              <div className="space-y-3 pl-6">
                <FuzzyDateField
                  idPrefix="add-death"
                  value={deathDate}
                  onChange={setDeathDate}
                  disabled={saving}
                />
                <PlaceField
                  value={deathPlace}
                  onChange={setDeathPlace}
                  disabled={saving}
                  placeholder={t('Where did they pass away?')}
                  pendingNew={birthPlace?.kind === 'new' ? [birthPlace.name] : undefined}
                />
              </div>
            )}
          </div>

          {mustChooseFamily && (
            <div className="space-y-2 border-t pt-4">
              <Label>{t('Which family?')}</Label>
              <p className="text-xs text-neutral-500">
                {t(
                  "{name} has more than one family on record, so we can't tell which one this child belongs to.",
                  { name: anchorName }
                )}
              </p>
              <div className="space-y-1.5">
                {families.map((family, index) => {
                  // The partner is whichever parent slot isn't the anchor.
                  const otherHandle =
                    family.father === anchor.handle ? family.mother : family.father
                  const partner = otherHandle ? request.nameOf?.(otherHandle) : ''
                  return (
                    <button
                      key={family.handle}
                      type="button"
                      onClick={() => setFamilyHandle(family.handle)}
                      className={`w-full rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                        familyHandle === family.handle
                          ? 'border-neutral-900 bg-neutral-50'
                          : 'border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      <span className="font-medium">
                        {partner
                          ? t('with {name}', { name: partner })
                          : t('Family {n}', { n: index + 1 })}
                      </span>
                      <span className="ml-2 text-neutral-500">
                        {!partner && otherHandle ? t('partner not loaded · ') : ''}
                        {!otherHandle ? t('no partner recorded · ') : ''}
                        {family.children.length === 0
                          ? t('no children yet')
                          : family.children.length === 1
                            ? t('1 child')
                            : t('{n} children', { n: family.children.length })}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {error && (
            <p className="flex items-start gap-2 text-sm text-red-600">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              {t('Cancel')}
            </Button>
            <Button type="button" variant="outline" onClick={() => submit(true)} disabled={saving}>
              {t('Add & open full profile')}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {saving ? t('Adding…') : t('Add to the tree')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
