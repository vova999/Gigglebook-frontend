'use client'

import { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import { BaseChartProps, PersonNode } from '../base/types'
import { getTreeSettings } from '@/app/(main)/tree/components/TreeSettings'
import { getRelationshipPeople } from '@/lib/api/tree'
import { getPersonName, getBirthDate, getDeathDate } from '../utils/tree-builder'

/* =========================================================================
   MyHeritage-style family-tree presentation.

   Layout model (not a generic graph layout):
   - Strict fixed-Y generation rows (constant ROW_SPACING, no compression).
   - Root fixed at the centre. Ancestors fan out recursively above (a pedigree
     of couples); descendants are laid out below; the root's spouses sit in a
     left-to-right chain; the root's siblings sit in the root's row.
   - Horizontal placement is "expanding X with minimum-gap enforcement":
     leaves are packed left-to-right, parents are centred over their children,
     and ancestor couples are pushed apart only as much as their subtrees need.
   - Connectors are drawn as the "bus" pattern: a marriage bar between spouses,
     a vertical drop to a horizontal child rail (rounded corners), then a drop
     to each child. Ex/divorced unions use a dashed marriage bar.
   ========================================================================= */

// Card + spacing constants (px, internal units — D3 zoom scales them on screen).
const CARD_W = 138
const CARD_H = 178
const ROW_SPACING = 280 // top-to-top distance between generation rows
const SPOUSE_GAP = 24 // edge gap between two spouses in a couple
const SPOUSE_STEP = CARD_W + SPOUSE_GAP // 162 — left-to-left of a couple
const SIBLING_GAP = 48 // edge gap between siblings (step = CARD_W + gap = 186)
const SUBTREE_GAP = 120 // gap between separate family units / cousin blocks
const TREE_GAP = 120 // gap between disconnected lineage blocks (separate apex trees)
const CORNER_R = 30 // child-rail rounded-corner radius
const MARRIAGE_BAR_DY = 148.5 // marriage bar, measured down from card top
const CHILD_RAIL_DY = 221.5 // child rail, measured down from parent card top

const GENDER_COLOR = (g?: number) =>
  g === 1 ? '#17B4CE' : g === 0 ? '#FC8181' : '#CCCCCC'
const CONNECTOR = '#999999'
const ROOT_RING = '#b23a2a' // lacquer accent marks the root person

interface XY {
  x: number
  y: number
}

interface FamilyLite {
  handle?: string
  father: string | null
  mother: string | null
  children: string[]
  divorced: boolean
}

export function RelationshipGraph({ personId, onPersonSelect, settings }: BaseChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [people, setPeople] = useState<PersonNode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // ---- Load the people around the root ------------------------------------
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!personId) return
      setLoading(true)
      setError(null)
      try {
        const treeSettings = { ...getTreeSettings(), ...settings }
        // The family tree is bounded purely by degree of separation from the root.
        const degrees = Math.max(treeSettings.maxDegreeOfSeparation ?? 2, 2)
        const data = await getRelationshipPeople(personId, degrees, 'en')
        if (cancelled) return
        if (!data || data.length === 0) {
          setError('No data found for this person')
          setPeople([])
          return
        }
        setPeople(data)
      } catch (err) {
        console.error('Error loading relationship data:', err)
        if (!cancelled) setError('Failed to load family tree')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [personId, settings])

  // ---- Compute the layout, then render with D3 ----------------------------
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || people.length === 0) return

    const treeSettings = { ...getTreeSettings(), ...settings }
    const nameFormat = treeSettings.nameDisplayFormat ?? 'surname-first'
    const showInLaws = treeSettings.showInLaws ?? false

    // ----- Indexes --------------------------------------------------------
    const byHandle = new Map<string, PersonNode>()
    people.forEach((p) => byHandle.set(p.handle, p))

    const rootPerson = people.find((p) => p.gramps_id === personId) || people[0]
    if (!rootPerson) return
    const rootHandle = rootPerson.handle

    // Resolve a father/mother/child reference (handle or gramps_id) to a handle
    // that exists in our fetched set.
    const resolveRef = (ref: string | null | undefined): string | null => {
      if (!ref) return null
      if (byHandle.has(ref)) return ref
      const byGid = people.find((p) => p.gramps_id === ref)
      return byGid?.handle ?? null
    }

    const parentsOf = (handle: string): { father: string | null; mother: string | null } => {
      const ppf = byHandle.get(handle)?.extended?.primary_parent_family as any
      if (!ppf) return { father: null, mother: null }
      return {
        father: resolveRef(ppf.father ?? ppf.father_handle ?? ppf.father_ref ?? null),
        mother: resolveRef(ppf.mother ?? ppf.mother_handle ?? ppf.mother_ref ?? null),
      }
    }

    const familiesOf = (handle: string): FamilyLite[] => {
      const fams = (byHandle.get(handle)?.extended?.families as any[]) || []
      return fams.map((f) => ({
        handle: f.handle,
        father: resolveRef(f.father ?? f.father_handle),
        mother: resolveRef(f.mother ?? f.mother_handle),
        children: (f.children || [])
          .map((c: any) => resolveRef(typeof c === 'string' ? c : c?.ref || c?.handle))
          .filter((c: string | null): c is string => !!c),
        divorced: /divor|annul|separat/i.test(String(f.relationship_type || '')),
      }))
    }

    // ----- Layout state ---------------------------------------------------
    // The chart shows EVERY fetched person — everyone within the chosen degree
    // of separation — laid out as a MyHeritage-style side-split pedigree:
    //   1. BFS from the root gives every reachable person a generation (row):
    //      +1 per step up, -1 per step down, same row for a spouse.
    //   2. Lay out the X axis as recursively side-split bands: the focus
    //      person's father's whole lineage (his siblings, their descendants and
    //      his ancestors) occupies a disjoint band to the LEFT, the mother's a
    //      band to the RIGHT, and the split repeats at every couple going up.
    //      Each recursive call lays its cards out in a LOCAL x-space and returns
    //      a `Block` whose extent is kept in sync through shift()/union(); bands
    //      are then placed in disjoint x-ranges so connector lines never cross
    //      and the children of different families never mix.
    const pos = new Map<string, XY>()
    const placed = new Set<string>()

    // ----- 1. Generation (row) for every reachable person ------------------
    const gen = new Map<string, number>()
    gen.set(rootHandle, 0)
    const queue: string[] = [rootHandle]
    while (queue.length > 0) {
      const h = queue.shift()!
      const g = gen.get(h)!
      // Parents sit one row up.
      const { father, mother } = parentsOf(h)
      ;[father, mother].forEach((p) => {
        if (p && byHandle.has(p) && !gen.has(p)) {
          gen.set(p, g + 1)
          queue.push(p)
        }
      })
      // Spouses share the row; children sit one row down.
      familiesOf(h).forEach((f) => {
        const spouse = f.father === h ? f.mother : f.father
        if (spouse && byHandle.has(spouse) && !gen.has(spouse)) {
          gen.set(spouse, g)
          queue.push(spouse)
        }
        f.children.forEach((c) => {
          if (byHandle.has(c) && !gen.has(c)) {
            gen.set(c, g - 1)
            queue.push(c)
          }
        })
      })
    }

    const place = (handle: string, centerX: number) => {
      pos.set(handle, { x: centerX, y: -(gen.get(handle) ?? 0) * ROW_SPACING })
      placed.add(handle)
    }

    // ----- 2. Block primitives (overlap-free via measure-then-translate) ---
    // Every layout call builds its cards in a LOCAL x-space and returns a Block.
    // Blocks only move via shift()/union(), which keep minX/maxX in sync — that
    // invariant is what lets us place two bands in disjoint x-ranges safely.
    type Block = { xs: Map<string, number>; minX: number; maxX: number }
    const emptyBlock = (): Block => ({ xs: new Map(), minX: Infinity, maxX: -Infinity })
    const isEmpty = (b: Block) => b.xs.size === 0
    const add = (b: Block, handle: string, cx: number) => {
      b.xs.set(handle, cx)
      b.minX = Math.min(b.minX, cx - CARD_W / 2)
      b.maxX = Math.max(b.maxX, cx + CARD_W / 2)
    }
    const shift = (b: Block, dx: number): Block => {
      if (dx !== 0 && !isEmpty(b)) {
        for (const [h, x] of b.xs) b.xs.set(h, x + dx)
        b.minX += dx
        b.maxX += dx
      }
      return b
    }
    const union = (...bs: Block[]): Block => {
      const out = emptyBlock()
      for (const b of bs) {
        if (isEmpty(b)) continue
        for (const [h, x] of b.xs) out.xs.set(h, x)
        out.minX = Math.min(out.minX, b.minX)
        out.maxX = Math.max(out.maxX, b.maxX)
      }
      return out
    }

    const laidOut = new Set<string>()
    const inSet = (h: string | null | undefined): h is string => !!h && gen.has(h)

    // A person's FULL siblings: children of the one family that has BOTH of the
    // person's (primary) parents. Half-siblings (a parent's other marriage) are
    // deliberately excluded here — they are laid out under that other marriage's
    // spouse instead. Includes the person themselves.
    const fullSiblingsOf = (personId: string): string[] => {
      const { father, mother } = parentsOf(personId)
      const fams = [
        ...(father ? familiesOf(father) : []),
        ...(mother ? familiesOf(mother) : []),
      ]
      const fam =
        fams.find(
          (f) => f.children.includes(personId) && f.father === father && f.mother === mother
        ) || fams.find((f) => f.children.includes(personId))
      const kids = fam ? fam.children.filter((c) => byHandle.has(c)) : []
      return kids.length ? kids : [personId]
    }

    // ----- (a) Descendant packer (DOWN only) — self-contained Block ---------
    // anchor + spouse-chain on top, descendants packed beneath and centred. A
    // fresh local cursor keeps the block independent so it can be translated.
    const layoutDescendants = (anchorId: string): Block => {
      const block = emptyBlock()
      let cursor = 0
      const pack = (personId: string): number => {
        if (laidOut.has(personId)) return block.xs.get(personId) ?? cursor
        laidOut.add(personId)
        const fams = familiesOf(personId)
          .map((f) => ({ ...f, spouse: f.father === personId ? f.mother : f.father }))
          .filter((f) => (f.spouse && byHandle.has(f.spouse)) || f.children.length > 0)

        // Lay out each marriage as its own slot so its children hang under the
        // right anchor: the FIRST marriage keeps person + spouse adjacent with
        // the children centred under the couple; LATER marriages put the spouse
        // directly over their own children, so half-siblings sit under their
        // own parent instead of under a couple-midpoint that lands elsewhere.
        let personX: number | null = null
        fams.forEach((f, fi) => {
          if (fi > 0) cursor += SUBTREE_GAP - SIBLING_GAP // gap between half-sib groups
          const spouseId =
            f.spouse && byHandle.has(f.spouse) && !laidOut.has(f.spouse) ? f.spouse : null

          // Pack this family's children (post-order) and find their centre.
          const childCenters: number[] = []
          f.children.forEach((childId) => {
            if (!byHandle.has(childId) || laidOut.has(childId)) return
            childCenters.push(pack(childId))
          })
          let anchorX: number
          if (childCenters.length > 0) {
            anchorX = (Math.min(...childCenters) + Math.max(...childCenters)) / 2
          } else {
            anchorX = cursor + CARD_W / 2
            cursor += CARD_W + SIBLING_GAP
          }

          if (fi === 0) {
            // Primary marriage: couple centred over the children.
            personX = spouseId ? anchorX - SPOUSE_STEP / 2 : anchorX
            add(block, personId, personX)
            if (spouseId) add(block, spouseId, personX + SPOUSE_STEP)
          } else if (spouseId) {
            // Later marriage: spouse sits over their own children.
            add(block, spouseId, anchorX)
          }
          if (spouseId) laidOut.add(spouseId)
          cursor = Math.max(cursor, block.maxX + SIBLING_GAP)
        })

        if (personX === null) {
          add(block, personId, cursor + CARD_W / 2)
          cursor += CARD_W + SIBLING_GAP
        }
        return block.xs.get(personId)!
      }
      pack(anchorId)
      return block
    }

    // Minimum rightward shift so that, on every shared generation row, the
    // left band's right-most card and the right band's left-most card keep a
    // SPOUSE_GAP. Lets a couple stay tight while their ancestors fan apart only
    // as much as a colliding row actually needs.
    const innerOverlap = (left: Block, right: Block): number => {
      const rMin = new Map<number, number>()
      for (const [h, x] of right.xs) {
        const g = gen.get(h) ?? 0
        rMin.set(g, Math.min(rMin.get(g) ?? Infinity, x - CARD_W / 2))
      }
      let need = 0
      for (const [h, x] of left.xs) {
        const g = gen.get(h) ?? 0
        const rm = rMin.get(g)
        if (rm !== undefined) need = Math.max(need, x + CARD_W / 2 + SPOUSE_GAP - rm)
      }
      return need
    }

    // Minimum OUTWARD shift so the sibling block `sib` clears `below` on every
    // shared generation row (keeping a SUBTREE_GAP). `belowOffset` translates
    // `below` into the sibling block's local frame. Because it is per-row,
    // siblings with no descendants on `below`'s rows don't get pushed out — they
    // stay tight beside the spine instead of clearing the whole centre block.
    const clearanceShift = (
      sib: Block,
      below: Block,
      belowOffset: number,
      side: 'left' | 'right'
    ): number => {
      const bMin = new Map<number, number>()
      const bMax = new Map<number, number>()
      for (const [h, x] of below.xs) {
        const g = gen.get(h) ?? 0
        const lx = x + belowOffset
        bMin.set(g, Math.min(bMin.get(g) ?? Infinity, lx - CARD_W / 2))
        bMax.set(g, Math.max(bMax.get(g) ?? -Infinity, lx + CARD_W / 2))
      }
      let need = 0
      for (const [h, x] of sib.xs) {
        const g = gen.get(h) ?? 0
        if (side === 'left') {
          const bm = bMin.get(g)
          if (bm !== undefined) need = Math.max(need, x + CARD_W / 2 + SUBTREE_GAP - bm)
        } else {
          const bm = bMax.get(g)
          if (bm !== undefined) need = Math.max(need, bm - (x - CARD_W / 2 - SUBTREE_GAP))
        }
      }
      return need
    }

    // ----- (b) One lineage band (spine person + collateral + ancestors) -----
    // Spine sits at local 0. Blood siblings are packed TIGHTLY to the OUTER
    // `side`, then the whole sibling group is pushed out only as far as a real
    // same-row collision with `below` (translated by -spineTargetX) requires.
    // The parents are centred just above the spine's fraternity.
    const layoutLineage = (
      spineId: string,
      side: 'left' | 'right',
      below: Block,
      spineTargetX: number,
      partnerId: string | null
    ): Block => {
      if (laidOut.has(spineId)) return emptyBlock()
      laidOut.add(spineId)

      const band = emptyBlock()
      add(band, spineId, 0)

      // Outer units, packed away from centre then cleared against `below`:
      //  (a) each EXTRA marriage (a spouse other than the couple partner) with
      //      THAT marriage's children centred under the spouse — placed NEAREST
      //      the spine so the spouse's marriage link doesn't cross the sibling
      //      families; the focus person's half-siblings thus sit under their own
      //      non-primary parent, just outside the spine, then
      //  (b) each FULL sibling with their own descendant subtree, further out.
      // The couple partner is placed across the seam by the caller, so it's
      // excluded here.
      const outer = emptyBlock()
      const sibIds: string[] = []
      let uc = side === 'left' ? -CARD_W / 2 - SUBTREE_GAP : CARD_W / 2 + SUBTREE_GAP
      const placeUnit = (unit: Block) => {
        if (isEmpty(unit)) return
        if (side === 'left') {
          shift(unit, uc - unit.maxX)
          uc = unit.minX - SUBTREE_GAP
        } else {
          shift(unit, uc - unit.minX)
          uc = unit.maxX + SUBTREE_GAP
        }
        for (const [h, x] of unit.xs) add(outer, h, x)
      }

      // (a) extra marriages (innermost): spouse over that marriage's children
      familiesOf(spineId).forEach((f) => {
        const sp = f.father === spineId ? f.mother : f.father
        if (!sp || !inSet(sp) || sp === partnerId || laidOut.has(sp)) return
        laidOut.add(sp)
        const kidBlocks: Block[] = []
        let kc = 0
        f.children.forEach((c) => {
          if (!byHandle.has(c) || laidOut.has(c)) return
          const cb = layoutDescendants(c)
          if (isEmpty(cb)) return
          shift(cb, kc - cb.minX)
          kc = cb.maxX + SIBLING_GAP
          kidBlocks.push(cb)
        })
        const kids = union(...kidBlocks)
        const unit = emptyBlock()
        const spouseX = isEmpty(kids) ? 0 : (kids.minX + kids.maxX) / 2
        add(unit, sp, spouseX)
        if (!isEmpty(kids)) for (const [h, x] of kids.xs) add(unit, h, x)
        placeUnit(unit)
      })

      // (b) full siblings (further out)
      fullSiblingsOf(spineId).forEach((sib) => {
        if (sib === spineId || laidOut.has(sib)) return
        const unit = layoutDescendants(sib)
        if (isEmpty(unit)) return
        sibIds.push(sib)
        placeUnit(unit)
      })

      // Push the outer block out just enough to clear `below` per row.
      if (!isEmpty(outer) && !isEmpty(below)) {
        const need = clearanceShift(outer, below, -spineTargetX, side)
        if (need > 0) shift(outer, side === 'left' ? -need : need)
      }
      for (const [h, x] of outer.xs) add(band, h, x)

      const fratCenters = [
        0,
        ...sibIds.map((s) => band.xs.get(s)!).filter((x): x is number => x !== undefined),
      ]
      const { father, mother } = parentsOf(spineId)
      if (inSet(father) || inSet(mother)) {
        const centroid = (Math.min(...fratCenters) + Math.max(...fratCenters)) / 2
        const up = layoutCouple(father, mother, centroid, band)
        return union(band, up)
      }
      return band
    }

    // ----- (c) A couple — kept adjacent, centred over the children ----------
    // Father's lineage fans LEFT, mother's RIGHT. The couple is placed a tight
    // SPOUSE_STEP apart over `centerOnX`; each side's siblings clear `below` per
    // row inside layoutLineage (so the couple never has to spread to dodge the
    // children). The two bands are then pushed symmetrically apart by the
    // minimum a colliding ancestor row needs — so the four grandparents fit
    // above without shoving Tuan and Huong far apart.
    const layoutCouple = (
      fatherId: string | null,
      motherId: string | null,
      centerOnX: number,
      below: Block
    ): Block => {
      const fTarget = centerOnX - SPOUSE_STEP / 2
      const mTarget = centerOnX + SPOUSE_STEP / 2
      const left = inSet(fatherId) ? layoutLineage(fatherId, 'left', below, fTarget, motherId) : emptyBlock()
      const right = inSet(motherId) ? layoutLineage(motherId, 'right', below, mTarget, fatherId) : emptyBlock()

      if (!isEmpty(left) && !isEmpty(right)) {
        shift(left, fTarget - left.xs.get(fatherId!)!)
        shift(right, mTarget - right.xs.get(motherId!)!)
        const need = innerOverlap(left, right)
        if (need > 0) {
          shift(left, -need / 2)
          shift(right, need / 2)
        }
        return union(left, right)
      }
      // Only one parent in the set: centre that band over the children.
      const only = isEmpty(left) ? right : left
      const onlyId = isEmpty(left) ? motherId : fatherId
      if (!isEmpty(only) && onlyId) shift(only, centerOnX - only.xs.get(onlyId)!)
      return only
    }

    // ----- 3. Drive the layout from the root --------------------------------
    // Centre block = root (+ spouse + descendants) and root's siblings; the
    // root's parents (and all ancestors) split into left/right bands above.
    const rootDown = layoutDescendants(rootHandle)
    const rootSibs = fullSiblingsOf(rootHandle).filter((s) => s !== rootHandle && !laidOut.has(s))
    let center = rootDown
    if (rootSibs.length > 0) {
      const pieces = [rootDown]
      let cursor = rootDown.maxX + SUBTREE_GAP
      rootSibs.forEach((sib) => {
        const sub = layoutDescendants(sib)
        if (isEmpty(sub)) return
        shift(sub, cursor - sub.minX)
        cursor = sub.maxX + SUBTREE_GAP
        pieces.push(sub)
      })
      center = union(...pieces)
    }

    // Centre the parents over the MIDDLE of their children (root + siblings),
    // not just over the focus child, so the couple sits above the middle of the
    // whole child row and their families.
    const childCenters = [rootHandle, ...rootSibs]
      .map((h) => center.xs.get(h))
      .filter((x): x is number => typeof x === 'number')
    const childMid = childCenters.length
      ? (Math.min(...childCenters) + Math.max(...childCenters)) / 2
      : (center.minX + center.maxX) / 2
    const { father: rootFather, mother: rootMother } = parentsOf(rootHandle)
    let finalBlock = center
    if (inSet(rootFather) || inSet(rootMother)) {
      const ancestors = layoutCouple(rootFather, rootMother, childMid, center)
      finalBlock = union(center, ancestors)
    }

    // Commit local coordinates to absolute positions (y comes from gen).
    for (const [h, x] of finalBlock.xs) place(h, x)

    // In-law fragments: people the degree-of-separation query returned who never
    // got a pedigree position (an in-law's own relatives, an ancestor's extra
    // spouse, etc.). By default they're dropped so the chart is just the blood
    // family tree; with "Show detached in-laws" on, they're parked to the right
    // of the committed pedigree, each set off by a TREE_GAP.
    const parked = new Set<string>()
    if (showInLaws) {
      let fragCursor = isEmpty(finalBlock) ? 0 : finalBlock.maxX
      ;[...gen.keys()].forEach((h) => {
        if (placed.has(h)) return
        parked.add(h)
        fragCursor += TREE_GAP
        place(h, fragCursor + CARD_W / 2)
        fragCursor += CARD_W
      })
    }

    // ----- Collect family units for connector drawing ---------------------
    // A parked parent is treated as absent so we never draw a marriage bar
    // spanning the whole tree to a far-off fragment; the child still gets a
    // single-parent drop from the parent the pedigree did place.
    const seenFam = new Set<string>()
    const units: FamilyLite[] = []
    people.forEach((p) => {
      familiesOf(p.handle).forEach((f) => {
        const key = f.handle || `${f.father}|${f.mother}`
        if (seenFam.has(key)) return
        seenFam.add(key)
        const fa = f.father && pos.has(f.father) && !parked.has(f.father) ? f.father : null
        const mo = f.mother && pos.has(f.mother) && !parked.has(f.mother) ? f.mother : null
        if (!fa && !mo) return
        units.push({ ...f, father: fa, mother: mo })
      })
    })

    // ----- Render ---------------------------------------------------------
    const svg = d3.select(svgRef.current)
    const container = containerRef.current
    const { width, height } = container.getBoundingClientRect()
    svg.selectAll('*').remove()

    const g = svg.append('g').attr('id', 'chart-content')
    const connectorLayer = g.append('g').attr('id', 'connectors')
    const cardLayer = g.append('g').attr('id', 'cards')

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 3])
      .on('zoom', (event) => g.attr('transform', event.transform.toString()))
    svg.call(zoom)

    // Connectors (drawn under the cards).
    units.forEach((u) => drawFamilyConnector(connectorLayer, u, pos))

    // Cards.
    pos.forEach((xy, handle) => {
      const person = byHandle.get(handle)
      if (!person) return
      const node = cardLayer
        .append('g')
        .attr('class', 'card')
        .attr('transform', `translate(${xy.x},${xy.y})`)
      renderCard(node, person, {
        isRoot: handle === rootHandle,
        nameFormat,
        onSelect: onPersonSelect,
      })
    })

    // Fit the whole tree into view.
    const xs = [...pos.values()].map((p) => p.x)
    const ys = [...pos.values()].map((p) => p.y)
    const minX = Math.min(...xs) - CARD_W / 2
    const maxX = Math.max(...xs) + CARD_W / 2
    const minY = Math.min(...ys) - CARD_H / 2
    const maxY = Math.max(...ys) + CARD_H / 2
    const treeW = maxX - minX + 120
    const treeH = maxY - minY + 120
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    const scale = Math.min(width / treeW, height / treeH, 1)
    svg.call(
      zoom.transform,
      d3.zoomIdentity
        .translate(width / 2 - cx * scale, height / 2 - cy * scale)
        .scale(scale)
    )
  }, [people, settings, personId, onPersonSelect])

  if (loading) {
    return (
      <div
        className="flex h-full items-center justify-center"
        style={{
          color: 'var(--bronze-500)',
          fontFamily: 'var(--vf-font-mono)',
          fontSize: 12,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
        }}
      >
        <p>Gathering the family…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center" style={{ color: 'var(--lacquer-600)' }}>
        <p>{error}</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <svg ref={svgRef} width="100%" height="100%" className="cursor-move" style={{ background: 'transparent' }} />
    </div>
  )
}

/* ---- Connector drawing (bus pattern) ------------------------------------ */
function drawFamilyConnector(
  layer: d3.Selection<any, any, any, any>,
  unit: FamilyLite,
  pos: Map<string, XY>
) {
  const fa = unit.father ? pos.get(unit.father) : null
  const mo = unit.mother ? pos.get(unit.mother) : null
  const parents = [fa, mo].filter((p): p is XY => !!p)
  if (parents.length === 0) return

  const parentTop = parents[0]!.y - CARD_H / 2
  const barY = parentTop + MARRIAGE_BAR_DY
  // Marriage bar between two spouses (dashed if divorced).
  let barLeft = parents[0]!.x
  let barRight = parents[0]!.x
  if (parents.length === 2) {
    const [left, right] = parents[0]!.x <= parents[1]!.x ? [parents[0]!, parents[1]!] : [parents[1]!, parents[0]!]
    barLeft = left.x + CARD_W / 2
    barRight = right.x - CARD_W / 2
    layer
      .append('path')
      .attr('d', `M ${barLeft} ${barY} L ${barRight} ${barY}`)
      .attr('fill', 'none')
      .attr('stroke', CONNECTOR)
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', unit.divorced ? '8,3' : 'none')
  }

  const kids = unit.children.filter((c) => pos.has(c)).map((c) => pos.get(c)!)
  if (kids.length === 0) return

  const childTopY = kids[0]!.y - CARD_H / 2
  const railY = parentTop + CHILD_RAIL_DY
  const stroke = (d: string) =>
    layer.append('path').attr('d', d).attr('fill', 'none').attr('stroke', CONNECTOR).attr('stroke-width', 1.5)

  // Drop the child rail from the CHILDREN's centre, so the kids sit under their
  // own parent/couple. If that centre falls outside the marriage bar (e.g. a
  // later marriage whose kids sit under one spouse), bridge with a short
  // horizontal so the line stays orthogonal instead of bending diagonally.
  const kidXs = kids.map((k) => k.x)
  const kidsMidX = (Math.min(...kidXs) + Math.max(...kidXs)) / 2
  const tapX = Math.max(barLeft, Math.min(barRight, kidsMidX))
  if (tapX !== kidsMidX) stroke(`M ${tapX} ${barY} L ${kidsMidX} ${barY}`)
  stroke(`M ${kidsMidX} ${barY} L ${kidsMidX} ${railY}`)

  if (kids.length === 1) {
    const k = kids[0]!
    stroke(`M ${kidsMidX} ${railY} L ${k.x} ${railY} L ${k.x} ${childTopY}`)
    return
  }

  const sorted = kids.slice().sort((a, b) => a.x - b.x)
  const leftX = sorted[0]!.x
  const rightX = sorted[sorted.length - 1]!.x
  const r = Math.min(CORNER_R, (rightX - leftX) / 2, railY < childTopY ? childTopY - railY : CORNER_R)

  // Horizontal child rail with rounded outer corners, then drops to each child.
  stroke(
    `M ${leftX} ${childTopY} L ${leftX} ${railY + r} A ${r} ${r} 0 0 1 ${leftX + r} ${railY} ` +
      `L ${rightX - r} ${railY} A ${r} ${r} 0 0 1 ${rightX} ${railY + r} L ${rightX} ${childTopY}`
  )
  sorted.slice(1, -1).forEach((k) => stroke(`M ${k.x} ${railY} L ${k.x} ${childTopY}`))
}

/* ---- Card rendering (MyHeritage gender-border card) --------------------- */
function renderCard(
  g: d3.Selection<any, any, any, any>,
  person: PersonNode,
  opts: { isRoot: boolean; nameFormat: 'surname-first' | 'given-first'; onSelect?: (id: string) => void }
) {
  const left = -CARD_W / 2
  const top = -CARD_H / 2
  const cx = 0
  const gender = GENDER_COLOR(person.gender)
  const death = getDeathDate(person)

  // Selected/root highlight ring (drawn behind the card).
  if (opts.isRoot) {
    g.append('rect')
      .attr('x', left - 4)
      .attr('y', top - 4)
      .attr('width', CARD_W + 8)
      .attr('height', CARD_H + 8)
      .attr('rx', 11)
      .attr('fill', 'none')
      .attr('stroke', ROOT_RING)
      .attr('stroke-width', 3)
  }

  // Card background + gender-colored border.
  g.append('rect')
    .attr('x', left)
    .attr('y', top)
    .attr('width', CARD_W)
    .attr('height', CARD_H)
    .attr('rx', 8)
    .attr('fill', '#ffffff')
    .attr('stroke', gender)
    .attr('stroke-width', 2)
    .style('filter', 'drop-shadow(0 2px 6px rgba(58,48,36,0.10))')
    .style('cursor', 'pointer')
    .on('click', () => {
      if (opts.onSelect && person.gramps_id) opts.onSelect(person.gramps_id)
    })

  // Portrait (placeholder clipped to a circle), with gender ring.
  const photoCy = top + 44
  const photoR = 30
  const clipId = `card-portrait-${person.handle}`
  const defs = g.append('defs')
  defs
    .append('clipPath')
    .attr('id', clipId)
    .append('circle')
    .attr('cx', cx)
    .attr('cy', photoCy)
    .attr('r', photoR)
  g.append('image')
    .attr('href', '/vietfam/placeholder-portrait.svg')
    .attr('x', cx - photoR)
    .attr('y', photoCy - photoR)
    .attr('width', photoR * 2)
    .attr('height', photoR * 2)
    .attr('preserveAspectRatio', 'xMidYMid slice')
    .attr('clip-path', `url(#${clipId})`)
    .style('filter', death ? 'sepia(0.45) saturate(0.9)' : 'none')
    .style('pointer-events', 'none')
  g.append('circle')
    .attr('cx', cx)
    .attr('cy', photoCy)
    .attr('r', photoR)
    .attr('fill', 'none')
    .attr('stroke', gender)
    .attr('stroke-width', 2)
    .style('pointer-events', 'none')

  // Living indicator.
  if (!death) {
    g.append('circle')
      .attr('cx', cx + photoR * 0.72)
      .attr('cy', photoCy + photoR * 0.72)
      .attr('r', 4.5)
      .attr('fill', '#3c6b53')
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)
      .style('pointer-events', 'none')
  }

  // Name — given then surname, centred.
  const rawName = getPersonName(person, opts.nameFormat)
  const parts = rawName.split(', ')
  const given = parts.length > 1 ? parts.slice(1).join(' ') : parts[0] || '(Unknown)'
  const surname = parts.length > 1 ? parts[0] : ''
  const trunc = (s: string, n = 17) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

  const nameY = top + 96
  const text = (y: number, t: string, size: number, weight: number, fill: string, font: string) =>
    g
      .append('text')
      .attr('x', cx)
      .attr('y', y)
      .attr('text-anchor', 'middle')
      .attr('font-family', font)
      .attr('font-size', `${size}px`)
      .attr('font-weight', weight)
      .attr('fill', fill)
      .style('pointer-events', 'none')
      .text(t)

  text(nameY, trunc(given), 14, 600, '#1f1a12', "'Inter', system-ui, sans-serif")
  if (surname) text(nameY + 18, trunc(surname), 14, 600, '#1f1a12', "'Inter', system-ui, sans-serif")

  // Dates.
  const birth = getBirthDate(person)
  const years = birth || death ? `${birth ?? '?'}${death ? ` – ${death}` : ''}` : ''
  text(top + (surname ? 138 : 122), years, 11, 400, '#8a7a5a', "'JetBrains Mono', monospace")

  // Gramps id caption.
  text(top + CARD_H - 14, person.gramps_id, 9, 400, '#b8a684', "'JetBrains Mono', monospace")
}
