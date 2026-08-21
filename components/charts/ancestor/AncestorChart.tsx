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

const DEFAULT_ANCESTOR_GENERATIONS = 3

interface Slot {
  person?: PersonNode // undefined → "+ Add father/mother" placeholder
  role: 'root' | 'father' | 'mother'
  gen: number
  x: number
  y: number
  parents?: [Slot, Slot] // [father, mother] slots, present for known people below maxGen
  /**
   * For placeholders: the person whose parent slot this is — the anchor an
   * add starts from. Only set when the record itself is empty; a parent who
   * is recorded but fell outside the fetch window must not offer an add,
   * because "adding" them would create a second parent family.
   */
  childOf?: PersonNode
}

// Pedigree of the root person's direct ancestors with explicit add-parent
// slots where the record stops — the classic MyHeritage-style ancestor chart.
// Horizontal: root left, ancestors to the right (father branch above).
// Vertical: root at the bottom, ancestors stacked above (father branch left).
export function AncestorChart({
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
    Math.max(settings?.ancestorGenerations ?? DEFAULT_ANCESTOR_GENERATIONS, 2),
    5
  )
  const nameFormat = settings?.nameDisplayFormat ?? 'surname-first'
  const orientation = settings?.pedigreeOrientation ?? 'horizontal'

  // ---- Load the root's ancestors -------------------------------------------
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!personId) return
      setLoading(true)
      setError(null)
      try {
        const data = await getTreePeople(personId, maxGen, 1, 'en')
        if (cancelled) return
        if (!data || data.length === 0) {
          setError(t('No data found for this person'))
          setPeople([])
          return
        }
        setPeople(data)
      } catch (err) {
        console.error('Error loading ancestor data:', err)
        if (!cancelled) setError(t('Failed to load ancestors'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [personId, maxGen])

  // ---- Build + lay out the pedigree slots ----------------------------------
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

    // Gramps writes an absent parent as "" rather than null.
    const recorded = (ref: unknown): boolean => typeof ref === 'string' && ref.trim() !== ''

    // Every known person below the generation cap gets two parent slots —
    // a known ancestor when recorded, an add-parent placeholder when not.
    const build = (
      person: PersonNode | undefined,
      role: Slot['role'],
      gen: number,
      childOf?: PersonNode
    ): Slot => {
      const slot: Slot = { person, role, gen, x: 0, y: 0 }
      if (!person) slot.childOf = childOf
      if (person && gen < maxGen) {
        const pf = person.extended?.primary_parent_family as
          | { father?: string; mother?: string; father_handle?: string; mother_handle?: string }
          | undefined
        const fatherRef = pf?.father ?? pf?.father_handle
        const motherRef = pf?.mother ?? pf?.mother_handle
        slot.parents = [
          build(resolve(fatherRef), 'father', gen + 1, recorded(fatherRef) ? undefined : person),
          build(resolve(motherRef), 'mother', gen + 1, recorded(motherRef) ? undefined : person),
        ]
      }
      return slot
    }

    // Leaves take cross-axis space in order (father branch first); every
    // ancestor sits at the midpoint of its own two parent slots, and no slot
    // is ever granted less room than its own card needs (see
    // lib/tree/pedigree-layout). The cross axis is vertical when the chart
    // flows left-to-right, horizontal when it flows top-to-bottom.
    const rootSlot = build(root, 'root', 0)
    const cross = packPedigree(rootSlot, {
      branches: (s) => s.parents,
      pitch: (s) =>
        s.person
          ? horizontal ? LEAF_PITCH : V_LEAF_PITCH
          : horizontal ? PH_PITCH : V_PH_PITCH,
    })

    const flat: Slot[] = []
    const collect = (s: Slot) => {
      flat.push(s)
      s.parents?.forEach(collect)
    }
    collect(rootSlot)

    flat.forEach((s) => {
      if (horizontal) {
        s.x = s.gen * COL_STEP + CARD_W / 2
        s.y = cross.get(s)!
      } else {
        s.x = cross.get(s)!
      }
    })

    // Vertical rows count down from the deepest generation so the root lands
    // at the bottom of the chart.
    if (!horizontal) {
      const deepest = Math.max(...flat.map((s) => s.gen))
      flat.forEach((s) => {
        s.y = (deepest - s.gen) * V_ROW_STEP + V_CARD_H / 2
      })
    }

    const w = Math.max(...flat.map((s) => s.x + slotW(s, orientation) / 2))
    const h = Math.max(...flat.map((s) => s.y + slotH(s, orientation) / 2))
    return { slots: flat, treeW: w, treeH: h }
  }, [people, personId, maxGen, orientation])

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
        <p>{t('Tracing the line back…')}</p>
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
          {/* Connectors (under the cards): child edge → bracket → parent edge */}
          {slots
            .filter((s) => s.parents)
            .map((s, i) =>
              s.parents!.map((p, j) => {
                const from =
                  orientation === 'horizontal'
                    ? { x: s.x + CARD_W / 2, y: s.y }
                    : { x: s.x, y: s.y - V_CARD_H / 2 }
                const to =
                  orientation === 'horizontal'
                    ? { x: p.x - slotW(p, orientation) / 2, y: p.y }
                    : { x: p.x, y: p.y + slotH(p, orientation) / 2 }
                // Both arms fork at the middle of the generation gutter.
                const elbow =
                  orientation === 'horizontal'
                    ? from.x + (COL_STEP - CARD_W) / 2
                    : from.y - (V_ROW_STEP - V_CARD_H) / 2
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
                isRoot={s.role === 'root'}
                nameFormat={nameFormat}
                orientation={orientation}
                onSelect={onPersonSelect}
              />
            ) : (
              <PlaceholderCard
                key={`card-${i}`}
                slot={s}
                orientation={orientation}
                label={`+ ${relativeLabel(s.role as 'father' | 'mother')}`}
                onClick={
                  canEdit && onAddRelative && s.childOf
                    ? () => onAddRelative(s.childOf!, s.role as 'father' | 'mother', nameOf)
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
