'use client'

/**
 * Add a person — quick by default, deep on demand.
 *
 * Two honest modes, because the two real situations differ:
 *  - Most of the time someone is filling in a generation from memory: a
 *    name and a gender, next person. The essentials are the whole form.
 *  - Sometimes they're sitting with a document — then "Add more now" opens
 *    the details: other names, birth, passing, a first note, privacy. All
 *    of it lands in ONE transaction (person + events + new places + note),
 *    so there is never a half-recorded person.
 *
 * Two guards shape the flow:
 *  - As a name is typed, the search index is asked for near-matches —
 *    duplicate people are the classic family-tree wound, and the moment of
 *    typing the name is the only cheap time to catch one.
 *  - "Create & add another" keeps the surname and stays here, because real
 *    entry sessions are "my father and his six siblings", not one person.
 */

import * as React from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  TriangleAlert,
  UserPlus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { GenderSelector } from '@/components/forms/gender-selector'
import {
  FuzzyDateField,
  emptyFuzzyDate,
  lifeEventFrom,
  type FuzzyDateValue,
} from '@/components/forms/fuzzy-date-field'
import { PlaceField } from '@/components/forms/place-field'
import { createDetailedPerson, type PlaceValue } from '@/lib/api/person-create'
import { UNKNOWN, toGenderCode } from '@/lib/people/gender'
import { searchPage, type SearchHit } from '@/lib/api/search'
import { t } from '@/lib/i18n'

/**
 * Near-matches for the name being typed, straight from the search index.
 * Debounced so the index is asked about "Nguyễn Văn", not every keystroke.
 */
function useSimilarPeople(name: string) {
  const [settled, setSettled] = React.useState('')
  React.useEffect(() => {
    const timer = setTimeout(() => setSettled(name.trim()), 400)
    return () => clearTimeout(timer)
  }, [name])

  return useQuery({
    queryKey: ['similar-people', settled],
    enabled: settled.length >= 3,
    staleTime: 30_000,
    // Through the shared `searchPage`, so this inherits the type-filter
    // dialect negotiation. Hand-built params with a bare `type=person` drew a
    // 422 on older servers, which arrived as a value rather than an error and
    // read as "no similar people" — the duplicate guard quietly absent at
    // exactly the moment someone is adding a twin.
    queryFn: async () => {
      const { hits } = await searchPage({
        query: settled,
        entityType: 'person',
        page: 1,
        pageSize: 4,
      })
      return hits.filter((hit) => hit.object_type === 'person')
    },
  })
}

const hitName = (hit: SearchHit): string => {
  const profile = hit.object.profile
  const name = [profile?.name_surname, profile?.name_given].filter(Boolean).join(' ')
  return name || hit.object.gramps_id || t('Unnamed person')
}

const hitLifespan = (hit: SearchHit): string => {
  const born = hit.object.profile?.birth?.date
  const died = hit.object.profile?.death?.date
  if (!born && !died) return ''
  return `${born || '?'} – ${died || ''}`.trim().replace(/–$/, `– ${t('living or unknown')}`)
}

const hitParents = (hit: SearchHit): string => {
  const profile = hit.object.profile
  const parents = [profile?.father, profile?.mother]
    .map((p) => [p?.name_surname, p?.name_given].filter(Boolean).join(' '))
    .filter(Boolean)
  return parents.length ? t('child of {parents}', { parents: parents.join(' & ') }) : ''
}

/** "Is this them?" — shown only while there are hits worth comparing. */
function SimilarPeople({ hits }: { hits: SearchHit[] }) {
  if (hits.length === 0) return null
  return (
    <div className="rounded-md border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950">
      <p className="text-sm font-medium text-amber-900 dark:text-amber-100">{t('Already in the tree?')}</p>
      <p className="mt-0.5 text-xs text-amber-800 dark:text-amber-200">
        {t('Similar names found — open one in a new tab to compare before adding a twin.')}
      </p>
      <ul className="mt-2 space-y-1">
        {hits.map((hit) => {
          const detail = [hitLifespan(hit), hitParents(hit)].filter(Boolean).join(' · ')
          return (
            <li key={hit.handle}>
              <Link
                href={`/people/${hit.object.gramps_id || hit.handle}`}
                target="_blank"
                className="group flex items-baseline gap-2 rounded px-1.5 py-1 text-sm hover:bg-amber-100 dark:hover:bg-amber-900"
              >
                <span className="font-medium text-amber-950 underline-offset-2 group-hover:underline dark:text-amber-50">
                  {hitName(hit)}
                </span>
                {detail && (
                  <span className="text-xs text-amber-800 dark:text-amber-300">{detail}</span>
                )}
                <ExternalLink className="ml-auto h-3 w-3 shrink-0 self-center text-amber-700 dark:text-amber-400" />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** A labelled slice of the detail area, so sections read as one column of decisions. */
function DetailSection({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-3 border-t pt-5">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

export default function NewPersonPage() {
  const router = useRouter()
  const queryClient = useQueryClient()

  // Essentials
  const [surname, setSurname] = React.useState('')
  const [given, setGiven] = React.useState('')
  const [gender, setGender] = React.useState<number>(UNKNOWN)

  // Details, revealed on demand but always kept
  const [showDetails, setShowDetails] = React.useState(false)
  const [nickname, setNickname] = React.useState('')
  const [callName, setCallName] = React.useState('')
  const [title, setTitle] = React.useState('')
  const [suffix, setSuffix] = React.useState('')
  const [birthDate, setBirthDate] = React.useState<FuzzyDateValue>(emptyFuzzyDate)
  const [birthPlace, setBirthPlace] = React.useState<PlaceValue | undefined>()
  const [deceased, setDeceased] = React.useState(false)
  const [deathDate, setDeathDate] = React.useState<FuzzyDateValue>(emptyFuzzyDate)
  const [deathPlace, setDeathPlace] = React.useState<PlaceValue | undefined>()
  const [note, setNote] = React.useState('')
  const [privateRecord, setPrivateRecord] = React.useState(false)

  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const givenInput = React.useRef<HTMLInputElement>(null)

  const { data: similar = [] } = useSimilarPeople(`${given} ${surname}`)

  const save = async (addAnother: boolean) => {
    if (saving) return
    if (!given.trim() && !surname.trim()) {
      setError(t('Please give them a name.'))
      return
    }
    setSaving(true)
    setError(null)
    try {
      const created = await createDetailedPerson({
        given,
        surname,
        gender: toGenderCode(gender),
        nickname,
        callName,
        title,
        suffix,
        privateRecord,
        birth: lifeEventFrom(birthDate, birthPlace),
        death: deceased ? lifeEventFrom(deathDate, deathPlace) : undefined,
        note,
      })
      queryClient.invalidateQueries({ queryKey: ['people'] })
      queryClient.invalidateQueries({ queryKey: ['places'] })

      const displayName = [surname.trim(), given.trim()].filter(Boolean).join(' ')
      if (addAnother) {
        toast.success(t('{name} is in the tree', { name: displayName }), {
          action: {
            label: t('Open profile'),
            onClick: () => router.push(`/people/${created.handle}`),
          },
        })
        // A session of siblings shares a surname; everything personal resets.
        setGiven('')
        setGender(UNKNOWN)
        setNickname('')
        setCallName('')
        setTitle('')
        setSuffix('')
        setBirthDate(emptyFuzzyDate)
        setBirthPlace(undefined)
        setDeceased(false)
        setDeathDate(emptyFuzzyDate)
        setDeathPlace(undefined)
        setNote('')
        setSaving(false)
        givenInput.current?.focus()
      } else {
        toast.success(t('{name} is in the tree', { name: displayName }))
        router.push(`/people/${created.handle}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not add this person.'))
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/people">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('Back to People')}
          </Link>
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">{t('Add a person')}</h1>
        <p className="text-muted-foreground">
          {t('A name is enough to start — everything else can come now or later.')}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          save(false)
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>{t('Who are they?')}</CardTitle>
            <CardDescription>{t('Name and gender — the rest is optional.')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="surname">{t('Surname')}</Label>
                <Input
                  id="surname"
                  placeholder={t('Nguyễn')}
                  value={surname}
                  onChange={(e) => setSurname(e.target.value)}
                  disabled={saving}
                  autoComplete="off"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="given">{t('Given name')}</Label>
                <Input
                  id="given"
                  ref={givenInput}
                  placeholder={t('Ngọc Tú')}
                  value={given}
                  onChange={(e) => setGiven(e.target.value)}
                  disabled={saving}
                  autoComplete="off"
                  autoFocus
                />
              </div>
            </div>

            <SimilarPeople hits={similar} />

            <GenderSelector value={gender} onChange={setGender} disabled={saving} />

            {!showDetails ? (
              <div className="space-y-1 border-t pt-5">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-between"
                  onClick={() => setShowDetails(true)}
                  disabled={saving}
                >
                  {t('Add more now — other names, birth, passing, a first note')}
                  <ChevronDown className="h-4 w-4 opacity-60" />
                </Button>
                <p className="px-1 text-xs text-muted-foreground">
                  {t('Or skip it — all of this can be added later from their profile.')}
                </p>
              </div>
            ) : (
              <>
                <div className="flex justify-end border-t pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowDetails(false)}
                    disabled={saving}
                  >
                    {t('Hide details (what you typed is kept)')}
                    <ChevronUp className="ml-2 h-4 w-4" />
                  </Button>
                </div>

                <DetailSection
                  title={t('Names they also go by')}
                  hint={t('The names the family actually uses, and any formal trimmings.')}
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="nickname">{t('Nickname')}</Label>
                      <Input
                        id="nickname"
                        placeholder={t('Bé Tư')}
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        disabled={saving}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="call-name">{t('Called by')}</Label>
                      <Input
                        id="call-name"
                        placeholder={t('If it differs from the given name')}
                        value={callName}
                        onChange={(e) => setCallName(e.target.value)}
                        disabled={saving}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="title">{t('Title')}</Label>
                      <Input
                        id="title"
                        placeholder={t('Dr., Ông, Bà…')}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        disabled={saving}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="suffix">{t('Suffix')}</Label>
                      <Input
                        id="suffix"
                        placeholder={t('Jr., III…')}
                        value={suffix}
                        onChange={(e) => setSuffix(e.target.value)}
                        disabled={saving}
                      />
                    </div>
                  </div>
                </DetailSection>

                <DetailSection title={t('Birth')}>
                  <FuzzyDateField
                    idPrefix="birth"
                    value={birthDate}
                    onChange={setBirthDate}
                    disabled={saving}
                  />
                  <PlaceField
                    value={birthPlace}
                    onChange={setBirthPlace}
                    disabled={saving}
                    placeholder={t('Where were they born?')}
                    // A new place named in the death field ("died in Hanoi")
                    // is offered here for reuse before anything is saved.
                    pendingNew={
                      deceased && deathPlace?.kind === 'new' ? [deathPlace.name] : undefined
                    }
                  />
                </DetailSection>

                <DetailSection title={t('Passing')}>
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
                        idPrefix="death"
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
                </DetailSection>

                <DetailSection
                  title={t('First note')}
                  hint={t("Whatever the family knows — work, where they lived, how they're remembered.")}
                >
                  <Textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    disabled={saving}
                    rows={3}
                    placeholder={t('She ran the market stall in Hội An for forty years…')}
                  />
                </DetailSection>

                <DetailSection title={t('Privacy')}>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={privateRecord}
                      onCheckedChange={(checked) => setPrivateRecord(checked === true)}
                      disabled={saving}
                    />
                    {t('Mark this record private')}
                  </label>
                  <p className="pl-6 text-xs text-muted-foreground">
                    {t('Hidden from guest viewers; family members with edit rights still see it.')}
                  </p>
                </DetailSection>
              </>
            )}

            {error && (
              <p className="flex items-start gap-2 text-sm text-destructive">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-5">
              <Button type="button" variant="ghost" asChild disabled={saving}>
                <Link href="/people">{t('Cancel')}</Link>
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => save(true)}
                  disabled={saving}
                >
                  {t('Create & add another')}
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="mr-2 h-4 w-4" />
                  )}
                  {saving ? t('Creating…') : t('Create person')}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
