'use client'

/**
 * Found a chi: pick the ancestor, see who the tree seats under them, name it.
 *
 * Step one offers your own ancestors first — parents, grandparents,
 * great-grandparents, read from the tree around the person you claimed —
 * because the branch you want is almost always one of them; a search covers
 * the rest. Step two reads the seats (lib/tree/descendant-family.ts: every
 * descendant AND their spouses, the ancestor and theirs included), shows
 * how many already hold accounts, and proposes "Chi ông Ba" as the name.
 *
 * A chi is founded from inside it: if your own seat is not among them the
 * dialog says so and stops, unless you are a house keeper founding one on
 * the family's behalf. The backend enforces the same rule.
 */

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { getTreePeople } from '@/lib/api/tree'
import { usePerson } from '@/hooks/use-people'
import { useHouseMembers } from '@/hooks/use-house-members'
import { useCreateBranch } from '@/hooks/use-branches'
import type { TaggablePerson } from '@/hooks/use-home-data'
import { fetchDescendantFamily } from '@/lib/tree/descendant-family'
import { defaultChiName } from '@/lib/home/chi-name'
import { personName } from '@/lib/people/person-name'
import type { HouseSession } from '@/lib/auth/sessions'
import type { PersonNode } from '@/components/charts/base/types'
import { PersonTagPicker } from '@/components/home/person-tag-picker'
import { t } from '@/lib/i18n'

const LABEL_STYLE = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 10,
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'var(--bronze-500)',
} as const

const QUIET_STYLE = {
  fontFamily: 'var(--vf-font-display)',
  fontStyle: 'italic',
  fontSize: 13,
  color: 'var(--vf-fg-3)',
  lineHeight: 1.45,
} as const

const GENERATION_WORD: Record<number, string> = {
  1: 'your parent',
  2: 'your grandparent',
  3: 'your great-grandparent',
}

interface Ancestor {
  handle: string
  name: string
  generation: number
}

/** Parents, grandparents, great-grandparents of one person, nearest first. */
export function ancestorsOf(nodes: PersonNode[], myHandle: string): Ancestor[] {
  const byHandle = new Map(nodes.map((node) => [node.handle, node]))
  const out: Ancestor[] = []
  const seen = new Set([myHandle])
  let frontier = [myHandle]
  for (let generation = 1; generation <= 3 && frontier.length > 0; generation++) {
    const next: string[] = []
    for (const handle of frontier) {
      const family = byHandle.get(handle)?.extended?.primary_parent_family as
        | { father?: string; mother?: string; father_handle?: string; mother_handle?: string }
        | undefined
      for (const parent of [
        family?.father ?? family?.father_handle,
        family?.mother ?? family?.mother_handle,
      ]) {
        if (!parent || seen.has(parent)) continue
        seen.add(parent)
        const node = byHandle.get(parent)
        if (!node) continue
        out.push({ handle: parent, name: personName(node), generation })
        next.push(parent)
      }
    }
    frontier = next
  }
  return out
}

export function CreateChiDialog({
  open,
  onOpenChange,
  house,
  myPersonHandle,
  canManage,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  house: HouseSession
  /** My seat on this tree, if I claimed one. */
  myPersonHandle: string | null
  /** A house keeper may found a chi they do not sit in. */
  canManage: boolean
}) {
  const router = useRouter()
  const create = useCreateBranch()
  const [anchor, setAnchor] = useState<TaggablePerson | null>(null)
  const [name, setName] = useState('')

  useEffect(() => {
    if (open) {
      setAnchor(null)
      setName('')
    }
  }, [open])

  // My ancestors, from the tree around my claimed person.
  const me = usePerson(myPersonHandle ?? '', { enabled: open && Boolean(myPersonHandle) })
  const myGrampsId = me.data && 'gramps_id' in me.data ? (me.data.gramps_id ?? null) : null
  const around = useQuery({
    queryKey: ['chi-ancestors', house.id, myGrampsId],
    queryFn: () => getTreePeople(myGrampsId!, 3, 0),
    enabled: open && Boolean(myGrampsId),
    staleTime: 5 * 60 * 1000,
  })
  const ancestors = useMemo(
    () => (around.data && myPersonHandle ? ancestorsOf(around.data, myPersonHandle) : []),
    [around.data, myPersonHandle]
  )

  // The seats under the chosen anchor.
  const family = useQuery({
    queryKey: ['descendant-family', house.id, anchor?.handle],
    queryFn: () => fetchDescendantFamily(anchor!.handle),
    enabled: open && Boolean(anchor),
    staleTime: 60 * 1000,
    retry: false,
  })
  useEffect(() => {
    if (family.data) setName(defaultChiName(family.data.anchor))
  }, [family.data])

  const members = useHouseMembers(house.id)
  const accounts = useMemo(
    () => new Set((members.data ?? []).map((m) => m.personHandle).filter(Boolean)),
    [members.data]
  )
  const seats = family.data?.people ?? []
  const withAccounts = seats.filter((p) => accounts.has(p.handle)).length
  const mineInside = Boolean(myPersonHandle && seats.some((p) => p.handle === myPersonHandle))
  const blocked = family.data ? !mineInside && !canManage : false

  const found = () => {
    if (!anchor || !family.data) return
    create.mutate(
      {
        houseId: house.id,
        input: {
          anchorPersonHandle: anchor.handle,
          name: name.trim(),
          personHandles: seats.map((p) => p.handle),
        },
      },
      {
        onSuccess: (branch) => {
          onOpenChange(false)
          router.push(`/family/${house.id}/chi/${branch.id}`)
        },
      }
    )
  }

  const shownNames = seats.slice(0, 8).map((p) => p.name)
  const moreNames = seats.length - shownNames.length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="vietfam sm:max-w-[480px]" style={{ background: 'var(--paper-0)' }}>
        <DialogHeader>
          <DialogTitle
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontWeight: 500,
              fontSize: 24,
              letterSpacing: '-0.01em',
              color: 'var(--vf-fg-1)',
            }}
          >
            {t('Found a chi')}
          </DialogTitle>
          <DialogDescription style={{ ...QUIET_STYLE, fontSize: 14 }}>
            {t(
              'One branch of {family}: everyone under one ancestor, and what is written for them stays with them.',
              { family: house.label }
            )}
          </DialogDescription>
        </DialogHeader>

        {!anchor ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {ancestors.length > 0 ? (
              <div>
                <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>{t('Anchored to')}</div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {ancestors.map((person) => (
                    <button
                      key={person.handle}
                      type="button"
                      onClick={() => setAnchor({ handle: person.handle, name: person.name })}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: 10,
                        width: '100%',
                        textAlign: 'left',
                        padding: '9px 0',
                        background: 'none',
                        border: 'none',
                        borderBottom: '1px dotted var(--vf-border)',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--vf-font-display)',
                          fontSize: 15,
                          color: 'var(--vf-fg-1)',
                        }}
                      >
                        {person.name}
                      </span>
                      <span style={{ ...LABEL_STYLE, color: 'var(--vf-fg-4)' }}>
                        {t(GENERATION_WORD[person.generation] ?? 'your ancestor')}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : around.isLoading ? (
              <div style={QUIET_STYLE}>{t('Reading the tree…')}</div>
            ) : null}
            <PersonTagPicker
              selected={[]}
              onChange={(list) => setAnchor(list[0] ?? null)}
              label={ancestors.length > 0 ? t('Or another ancestor') : t('Anchored to')}
            />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ ...LABEL_STYLE, marginBottom: 6 }}>{t('Anchored to')}</div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--vf-font-display)',
                    fontSize: 17,
                    color: 'var(--vf-fg-1)',
                  }}
                >
                  {anchor.name}
                </span>
                <button
                  type="button"
                  onClick={() => setAnchor(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                    fontSize: 12,
                    color: 'var(--vf-fg-4)',
                    textDecoration: 'underline',
                    textUnderlineOffset: 3,
                  }}
                >
                  {t('change')}
                </button>
              </div>
            </div>

            {family.isLoading ? (
              <div style={QUIET_STYLE}>{t('Reading the tree…')}</div>
            ) : family.isError ? (
              <div style={{ ...QUIET_STYLE, color: 'var(--lacquer-600)' }}>
                {family.error instanceof Error
                  ? family.error.message
                  : t('Could not read the tree')}
              </div>
            ) : family.data ? (
              <>
                <div>
                  <div style={{ fontSize: 13.5, color: 'var(--vf-fg-1)' }}>
                    {t('{n} people under {name}', { n: seats.length, name: anchor.name })}
                    {withAccounts > 0
                      ? ` · ${t('{k} of them have accounts', { k: withAccounts })}`
                      : ''}
                  </div>
                  <div style={{ ...QUIET_STYLE, fontSize: 12.5, marginTop: 4 }}>
                    {shownNames.join(', ')}
                    {moreNames > 0 ? ` ${t('and {n} more', { n: moreNames })}` : ''}
                  </div>
                </div>
                <div>
                  <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>{t('Its name')}</div>
                  <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
                </div>
                {blocked ? (
                  <div style={{ ...QUIET_STYLE, color: 'var(--lacquer-600)' }}>
                    {t("You're not under {name} — a chi is founded from inside it.", {
                      name: anchor.name,
                    })}
                  </div>
                ) : null}
              </>
            ) : null}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="vf-btn vf-btn-ghost"
                style={{ fontSize: 13 }}
                onClick={() => onOpenChange(false)}
              >
                {t('Not now')}
              </button>
              <button
                type="button"
                className="vf-btn vf-btn-primary"
                style={{ fontSize: 13 }}
                disabled={!family.data || blocked || !name.trim() || create.isPending}
                onClick={found}
              >
                {create.isPending ? t('Founding…') : t('Found this chi')}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
