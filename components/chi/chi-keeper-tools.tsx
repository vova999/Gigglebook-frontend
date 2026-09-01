'use client'

/**
 * The chi keeper's drawer, folded shut in the rail like the house keeper's.
 *
 * Four levers: the name, the cover, "follow the tree" (re-read who stands
 * under the anchor now — a birth, a marriage, a correction on the tree —
 * while the keeper's own add/remove words survive), and deletion, which the
 * backend allows only for an empty chi. Who is in the chi is corrected on
 * the members card, next to the people it concerns.
 *
 * Re-reading the tree goes through the active family's session (filter
 * rules travel the main API client), so it steps into this family first —
 * silently, the way inviting does.
 */

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { uploadHouseCover } from '@/lib/api/social/house-settings'
import { fetchDescendantFamily } from '@/lib/tree/descendant-family'
import { setActiveHouse, type HouseSession } from '@/lib/auth/sessions'
import { useBranchPeople, useDeleteBranch, useUpdateBranch } from '@/hooks/use-branches'
import type { Branch, BranchDetail } from '@/types/social'
import { t } from '@/lib/i18n'

const LABEL_STYLE = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 10,
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'var(--bronze-500)',
} as const

const HINT_STYLE = { fontSize: 11.5, color: 'var(--vf-fg-4)', lineHeight: 1.4 } as const

export function ChiKeeperTools({
  house,
  chi,
  detail,
  anchorName,
  isActive,
}: {
  house: HouseSession
  chi: Branch
  detail: BranchDetail | undefined
  anchorName: string
  isActive: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(chi.name)
  const [deleteArmed, setDeleteArmed] = useState(false)
  const [rereading, setRereading] = useState(false)
  const coverInput = useRef<HTMLInputElement>(null)
  const update = useUpdateBranch()
  const reseat = useBranchPeople()
  const remove = useDeleteBranch()
  const Chevron = open ? ChevronDown : ChevronRight
  const ids = { houseId: house.id, branchId: chi.id }

  const saveName = () => {
    const next = name.trim()
    if (next && next !== chi.name) update.mutate({ ...ids, patch: { name: next } })
  }

  const changeCover = async (file: File) => {
    try {
      const url = await uploadHouseCover(house, file)
      update.mutate({ ...ids, patch: { coverUrl: url } })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Photo upload failed'))
    }
  }

  const followTheTree = async () => {
    if (!isActive) setActiveHouse(house.id)
    setRereading(true)
    try {
      const family = await fetchDescendantFamily(chi.anchorPersonHandle)
      const next = family.people.map((p) => p.handle)
      const before = new Set(detail?.people ?? [])
      const after = new Set(next)
      const added = next.filter((h) => !before.has(h)).length
      const gone = [...before].filter((h) => !after.has(h)).length
      reseat.mutate(
        { ...ids, personHandles: next },
        {
          onSuccess: () =>
            toast.success(
              added || gone
                ? t('{added} newly seated, {gone} no longer under {name}', {
                    added,
                    gone,
                    name: anchorName,
                  })
                : t('Nothing changed — the chi already matches the tree.')
            ),
        }
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not read the tree'))
    } finally {
      setRereading(false)
    }
  }

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid var(--vf-border)',
        borderRadius: 10,
        padding: '12px 16px',
        boxShadow: 'var(--vf-shadow-xs)',
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      >
        <span style={LABEL_STYLE}>{t('Chi keeper tools')}</span>
        <Chevron className="h-3.5 w-3.5" style={{ color: 'var(--vf-fg-4)' }} />
      </button>

      {open ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 12 }}>
          <div>
            <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>{t('Name')}</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveName()
                }}
              />
              <button
                type="button"
                className="vf-btn vf-btn-secondary"
                style={{ fontSize: 12, whiteSpace: 'nowrap' }}
                disabled={update.isPending || !name.trim() || name.trim() === chi.name}
                onClick={saveName}
              >
                {t('Save')}
              </button>
            </div>
          </div>

          <div>
            <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>{t('Cover photo')}</div>
            <input
              ref={coverInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void changeCover(file)
                e.target.value = ''
              }}
            />
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="vf-btn vf-btn-secondary"
                style={{ fontSize: 12 }}
                disabled={update.isPending}
                onClick={() => coverInput.current?.click()}
              >
                {chi.coverUrl ? t('Change cover') : t('Add a cover photo')}
              </button>
              {chi.coverUrl ? (
                <button
                  type="button"
                  className="vf-btn vf-btn-ghost"
                  style={{ fontSize: 12 }}
                  disabled={update.isPending}
                  onClick={() => update.mutate({ ...ids, patch: { coverUrl: null } })}
                >
                  {t('Remove')}
                </button>
              ) : null}
            </div>
          </div>

          <div>
            <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>{t('Follow the tree')}</div>
            <div style={{ ...HINT_STYLE, marginBottom: 8 }}>
              {t(
                'Re-read who stands under {name} now — a birth, a marriage, a correction. What you let in or kept out by hand stays.',
                { name: anchorName }
              )}
            </div>
            <button
              type="button"
              className="vf-btn vf-btn-secondary"
              style={{ fontSize: 12 }}
              disabled={rereading || reseat.isPending}
              onClick={() => void followTheTree()}
            >
              {rereading || reseat.isPending ? t('Reading the tree…') : t('Re-read the tree')}
            </button>
          </div>

          <div>
            <div style={{ ...LABEL_STYLE, marginBottom: 8 }}>{t('Delete')}</div>
            {chi.postCount > 0 ? (
              <div style={HINT_STYLE}>
                {t(
                  "Take the memories down first — a chi with {n} memories in it can't be deleted.",
                  {
                    n: chi.postCount,
                  }
                )}
              </div>
            ) : (
              <button
                type="button"
                className="vf-btn vf-btn-ghost"
                style={{
                  fontSize: 12,
                  color: deleteArmed ? 'var(--vf-danger, #b3261e)' : undefined,
                }}
                disabled={remove.isPending}
                onClick={() => {
                  if (!deleteArmed) {
                    setDeleteArmed(true)
                    return
                  }
                  remove.mutate(ids, { onSuccess: () => router.push(`/family/${house.id}`) })
                }}
              >
                {deleteArmed ? t('Sure? Delete {chi}', { chi: chi.name }) : t('Delete this chi')}
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
