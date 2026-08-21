'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { BaseChartProps, PersonNode } from '../base/types'
import { getTreePeople } from '@/lib/api/tree'
import { getPersonName } from '../utils/tree-builder'
import { relativeLabel } from '@/lib/tree/add-relative'
import { packPedigree } from '@/lib/tree/pedigree-layout'
import {
  CARD_W,
  COL_STEP,
  LEAF_PITCH,
  PH_PITCH,
  V_CARD_H,
  V_ROW_STEP,
  V_LEAF_PITCH,
  V_PH_PITCH,
  CONNECTOR,
  PersonCard,
  PlaceholderCard,
  bracketPath,
  slotW,
  slotH,
} from '../pedigree/PedigreeCard'
import { t } from '@/lib/i18n'

const DEFAULT_DESCENDANT_GENERATIONS = 3

interface Slot {
  person?: PersonNode // undefined → "+ Add child" placeholder
  /** For placeholders: the parent the new child attaches to. */
  anchor?: PersonNode
  gen: number
  x: number
  y: number
  children?: Slot[]
}

// Pedigree of the root person's descendants — same presentation as the
// ancestors chart, flowing down the generations instead of back.
// Horizontal: root left, descendants to the right. Vertical: root at the
// top, descendants flowing down. The gia phả convention is configurable:
// daughters' children (cháu ngoại) can be included or the tree can follow
// sons' lines only.
export function DescendantChart({
  personId,
  onPersonSelect,
  settings,
  canEdit = false,
  onAddRelative,
}: BaseChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const gRef = useRef<SVGGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [people, setPeople] = useState<PersonNode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const maxGen = Math.min(
    Math.max(settings?.descendantGenerations ?? DEFAULT_DESCENDANT_GENERATIONS, 2),
    5
  )
  const includeMaternal = settings?.includeMaternalDescendants ?? true
  const nameFormat = settings?.nameDisplayFormat ?? 'surname-first'
  const orientation = settings?.pedigreeOrientation ?? 'horizontal'

  // ---- Load the root's descendants ------------------------------------------
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!personId) return
      setLoading(true)
      setError(null)
      try {
        const data = await getTreePeople(personId, 1, maxGen, 'en')
        if (cancelled) return
        if (!data || data.length === 0) {
          setError(t('No data found for this person'))
          setPeople([])
          return
        }
        setPeople(data)
      } catch (err) {
        console.error('Error loading descendant data:', err)
        if (!cancelled) setError(t('Failed to load descendants'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [personId, maxGen])

  // ---- Build + lay out the descendant slots ---------------------------------
  const { slots, treeW, treeH } = useMemo(() => {
    const empty = { slots: [] as Slot[], treeW: 0, treeH: 0 }
    if (people.length === 0) return empty
    const root = people.find((p) => p.gramps_id === personId)
    if (!root) return empty

    const horizontal = orientation === 'horizontal'
    const byHandle = new Map(people.map((p) => [p.handle, p]))
    const resolve = (ref: unknown): PersonNode | undefined => {
      if (!ref || typeof ref !== 'string') return undefined
      return byHandle.get(ref) ?? people.find((p) => p.gramps_id === ref)
    }

    // A person's children across all their families, in record order. The raw
    // family objects carry child refs either as plain handles or {ref} objects.
    type ChildRef = string | { ref?: string; handle?: string }
    const childrenOf = (person: PersonNode): PersonNode[] => {
      const families = (person.extended?.families ?? []) as Array<{
        children?: ChildRef[]
        child_ref_list?: ChildRef[]
      }>
      const seen = new Set<string>()
      const kids: PersonNode[] = []
      families.forEach((f) => {
        const refs = f?.children ?? f?.child_ref_list ?? []
        refs.forEach((c) => {
          const child = resolve(typeof c === 'string' ? c : c?.ref ?? c?.handle)
          if (child && !seen.has(child.handle)) {
            seen.add(child.handle)
            kids.push(child)
          }
        })
      })
      return kids
    }

    // Gramps gender: 0 = female, 1 = male. With the maternal line off, a
    // daughter still appears but her children (cháu ngoại) are not followed.
    const followLine = (person: PersonNode, gen: number) =>
      gen === 0 || includeMaternal || person.gender !== 0

    const build = (person: PersonNode, gen: number): Slot => {
      const slot: Slot = { person, gen, x: 0, y: 0 }
      if (gen < maxGen && followLine(person, gen)) {
        const kids: Slot[] = childrenOf(person).map((k) => build(k, gen + 1))
        // Keepers and editors get one more slot than there are children —
        // the place the next child will go.
        if (canEdit) kids.push({ anchor: person, gen: gen + 1, x: 0, y: 0 })
        if (kids.length > 0) slot.children = kids
      }
      return slot
    }

    // Leaves take cross-axis space in order; every parent sits at the midpoint
    // of their first and last child, and no one is ever granted less room than
    // their own card needs — a childless person holding only the "+ Add child"
    // slot used to be, and overlapped their sibling (see
    // lib/tree/pedigree-layout). The cross axis is vertical when the chart
    // flows left-to-right, horizontal when it flows top-to-bottom.
    const rootSlot = build(root, 0)
    const cross = packPedigree(rootSlot, {
      branches: (s) => s.children,
      pitch: (s) =>
        s.person
          ? horizontal ? LEAF_PITCH : V_LEAF_PITCH
          : horizontal ? PH_PITCH : V_PH_PITCH,
    })

    const flat: Slot[] = []
    const collect = (s: Slot) => {
      flat.push(s)
      s.children?.forEach(collect)
    }
    collect(rootSlot)

    flat.forEach((s) => {
      if (horizontal) {
        s.x = s.gen * COL_STEP + CARD_W / 2
        s.y = cross.get(s)!
      } else {
        s.x = cross.get(s)!
        s.y = s.gen * V_ROW_STEP + V_CARD_H / 2
      }
    })

    const w = Math.max(...flat.map((s) => s.x + slotW(s, orientation) / 2))
    const h = Math.max(...flat.map((s) => s.y + slotH(s, orientation) / 2))
    return { slots: flat, treeW: w, treeH: h }
  }, [people, personId, maxGen, includeMaternal, orientation, canEdit])

  // ---- Pan / zoom + initial fit ---------------------------------------------
  useEffect(() => {
    if (!svgRef.current || !gRef.current || !containerRef.current || slots.length === 0) return
    const svg = d3.select(svgRef.current)
    const g = d3.select(gRef.current)
    const { width, height } = containerRef.current.getBoundingClientRect()

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 3])
      // Let a click wobble a few px without being swallowed as a pan.
      .clickDistance(8)
      .on('zoom', (event) => g.attr('transform', event.transform.toString()))
    svg.call(zoom)

    const fitW = treeW + 120
    const fitH = treeH + 120
    const scale = Math.min(width / fitW, height / fitH, 1)
    svg.call(
      zoom.transform,
      d3.zoomIdentity
        .translate(width / 2 - (treeW / 2) * scale, height / 2 - (treeH / 2) * scale)
        .scale(scale)
    )
    return () => {
      svg.on('.zoom', null)
    }
  }, [slots, treeW, treeH])

  // The add form says "with Thanh Trinh" rather than "Family 2".
  const nameOf = (handle: string): string => {
    const known = people.find((p) => p.handle === handle)
    return known ? getPersonName(known, nameFormat).replace(/,\s*/g, ' ') : ''
  }

  if (loading) {
    return (
      <div
        className="flex h-full items-center justify-center"
        style={{ color: 'var(--bronze-500)', fontFamily: 'var(--vf-font-mono)', fontSize: 12, letterSpacing: '0.16em', textTransform: 'uppercase' }}
      >
        <p>{t('Following the line down…')}</p>
      </div>
    )
  }

  if (error || slots.length === 0) {
    return (
      <div className="flex h-full items-center justify-center" style={{ color: 'var(--lacquer-600)' }}>
        <p>{error || t('No data')}</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="h-full w-full" style={{ cursor: 'grab' }}>
      <svg ref={svgRef} width="100%" height="100%">
        <g ref={gRef}>
          {/* Connectors (under the cards): parent edge → bracket → child edge */}
          {slots
            .filter((s) => s.children?.length)
            .map((s, i) =>
              s.children!.map((c, j) => {
                const from =
                  orientation === 'horizontal'
                    ? { x: s.x + CARD_W / 2, y: s.y }
                    : { x: s.x, y: s.y + V_CARD_H / 2 }
                const to =
                  orientation === 'horizontal'
                    ? { x: c.x - slotW(c, orientation) / 2, y: c.y }
                    : { x: c.x, y: c.y - slotH(c, orientation) / 2 }
                // Every arm forks at the middle of the generation gutter.
                const elbow =
                  orientation === 'horizontal'
                    ? from.x + (COL_STEP - CARD_W) / 2
                    : from.y + (V_ROW_STEP - V_CARD_H) / 2
                return (
                  <path
                    key={`conn-${i}-${j}`}
                    d={bracketPath(orientation, from, to, elbow)}
                    fill="none"
                    stroke={CONNECTOR}
                    strokeWidth={1.5}
                  />
                )
              })
            )}

          {slots.map((s, i) =>
            s.person ? (
              <PersonCard
                key={`card-${i}`}
                slot={s}
                isRoot={s.gen === 0}
                nameFormat={nameFormat}
                orientation={orientation}
                onSelect={onPersonSelect}
              />
            ) : (
              <PlaceholderCard
                key={`card-${i}`}
                slot={s}
                orientation={orientation}
                label={`+ ${relativeLabel('child')}`}
                onClick={
                  onAddRelative && s.anchor
                    ? () => onAddRelative(s.anchor!, 'child', nameOf)
                    : undefined
                }
              />
            )
          )}
        </g>
      </svg>
    </div>
  )
}
