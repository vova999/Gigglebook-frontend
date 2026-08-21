'use client'

import { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import { BaseChartProps, PersonNode } from '../base/types'
import { GENDER_COLOR, CONNECTOR, ROOT_RING } from '../base/palette'
import { getTreeSettings } from '@/app/(main)/tree/components/TreeSettings'
import { getRelationshipPeople } from '@/lib/api/tree'
import { getPersonName, getBirthDate, getDeathDate, getPersonImageUrl } from '../utils/tree-builder'
import {
  anchorFromPerson,
  offeredRelatives,
  relativeLabel,
  type OfferedKind,
} from '@/lib/tree/add-relative'
import { GHOST, ringGeometry } from '@/lib/tree/ring-geometry'
import { FEMALE, MALE } from '@/lib/people/gender'
import { t } from '@/lib/i18n'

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
const CORNER_R = 30 // child-rail rounded-corner radius
const MARRIAGE_BAR_DY = 148.5 // marriage bar, measured down from card top
const CHILD_RAIL_DY = 221.5 // child rail, measured down from parent card top
const SPOUSE_RAISE = 18 // a reach-over marriage bar is lifted this much per in-between spouse
const T_STUB = 9 // length of the little T tick at each card edge a raised bar passes
const TICK_GAP = 5 // nudge the T tick this far into the gap, clear of the card border

// "Add a relative" ghost cards — smaller than a real card, so a ring of them
// reads as an invitation rather than as seven more people in the tree. Their
// placement is derived (and overlap-tested) in lib/tree/ring-geometry.
const GHOST_W = GHOST.w
const GHOST_H = GHOST.h
const RING = ringGeometry({ w: CARD_W, h: CARD_H })
const GHOST_SLOT = RING.slot
// The ring's connector lines. Light, because they are drawn on the dimming
// scrim, and 2px because the chart is often zoomed out below 1:1 — at the
// fitted scale of a large tree a hairline disappears entirely.
const GHOST_LINK = 'rgba(255,251,242,0.8)'
const GHOST_LINK_W = 2

// Palette lives in ../base/palette so every chart marks the root the same way.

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

export function RelationshipGraph({
  personId,
  onPersonSelect,
  onSetRoot,
  settings,
  canEdit = false,
  onAddRelative,
}: BaseChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [people, setPeople] = useState<PersonNode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Whose ring of "add a relative" ghosts is open, by handle.
  const [addFor, setAddFor] = useState<string | null>(null)
  // What the layout worked out, kept so the ghost ring can be drawn (and
  // erased) without re-running the whole layout.
  const layoutRef = useRef<{
    pos: Map<string, XY>
    byHandle: Map<string, PersonNode>
    rootHandle: string
    nameFormat: 'surname-first' | 'given-first'
  } | null>(null)
  // The zoom behaviour, kept so opening the ring can drive the camera.
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null)

  // ---- Load the people around the root ------------------------------------
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!personId) return
      setLoading(true)
      setError(null)
      try {
        const treeSettings = { ...getTreeSettings(), ...settings }
        // N = generations shown above & below; the kinship membership is then
        // computed client-side. The candidate fetch must reach FURTHER than N
        // (a cousin is 4 degrees away, and uncle/cousin subtrees descend N more
        // rows), so the degree-of-separation query is widened to N + 4.
        const n = Math.min(Math.max(treeSettings.maxDegreeOfSeparation ?? 2, 1), 5)
        const degrees = Math.min(n + 4, 9)
        const data = await getRelationshipPeople(personId, degrees, 'en')
        if (cancelled) return
        if (!data || data.length === 0) {
          setError(t('No data found for this person'))
          setPeople([])
          return
        }
        setPeople(data)
      } catch (err) {
        console.error('Error loading relationship data:', err)
        if (!cancelled) setError(t('Failed to load family tree'))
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
    // The chart is a kinship-bounded pedigree, NOT "everyone within N degrees".
    // Membership is a precise set of blood relatives (plus the spouses that
    // marry directly into it), tagged with a generation (row), then laid out as
    // a MyHeritage-style side-split pedigree (paternal band left, maternal
    // right, the split repeating at every couple going up).
    const pos = new Map<string, XY>()
    const placed = new Set<string>()

    // ----- 1. Kinship membership + generation (row) ------------------------
    // N = generations shown above AND below the focus person (single setting).
    // Who is included (focus = "me"):
    //   gen  0 : me, all my spouses, (half-)siblings + their spouses, cousins
    //   gen -k : all descendants + spouses of me, my siblings (nieces/nephews)
    //            and my uncles/aunts (cousins and below) — down to -N
    //   gen +1 : parents; half-siblings' other parent; uncles/aunts (parents'
    //            full siblings) + their spouses; half-uncles/aunts + spouses
    //   gen +2 : half-uncle/aunt's other parent (a grandparent's other spouse);
    //            grandparents (direct only) — when N >= 2
    //   gen +k : direct ancestors only (no collateral above the parent level)
    // No in-law families: a married-in spouse is a leaf — we never fan out
    // their separate ancestry.
    const N = Math.min(Math.max(treeSettings.maxDegreeOfSeparation ?? 2, 1), 5)
    const gen = new Map<string, number>()
    const setGen = (h: string | null | undefined, g: number) => {
      if (h && byHandle.has(h) && !gen.has(h)) gen.set(h, g)
    }
    const spouseOf = (f: FamilyLite, h: string) => (f.father === h ? f.mother : f.father)

    // A person's whole descendant subtree: every marriage's spouse (same row,
    // as a leaf) plus every child one row down, recursing until the -N floor.
    const addDescendants = (h: string, g: number) => {
      familiesOf(h).forEach((f) => {
        setGen(spouseOf(f, h), g) // spouse marries in — leaf, no in-law family
        if (g - 1 < -N) return
        f.children.forEach((c) => {
          if (!byHandle.has(c) || gen.has(c)) return
          setGen(c, g - 1)
          addDescendants(c, g - 1)
        })
      })
    }

    // me + my spouses + all my descendants
    gen.set(rootHandle, 0)
    addDescendants(rootHandle, 0)

    // my parents (gen 1) and the direct ancestor spine above them (direct only)
    const myParents = [parentsOf(rootHandle).father, parentsOf(rootHandle).mother]
      .filter((p): p is string => !!p && byHandle.has(p))
    myParents.forEach((p) => setGen(p, 1))

    // my (half-)siblings (gen 0), each with their own full descendant subtree
    // (spouses + nieces/nephews, down to -N) — symmetric with how uncles/aunts
    // are expanded — plus each half-sibling's other parent (gen 1)
    myParents.forEach((par) => {
      familiesOf(par).forEach((f) => {
        const other = spouseOf(f, par)
        const isHalf = !!other && !myParents.includes(other)
        f.children.forEach((c) => {
          if (!byHandle.has(c) || c === rootHandle || gen.has(c)) return
          setGen(c, 0) // (half-)sibling
          addDescendants(c, 0) // their spouses + nieces/nephews, down to -N
        })
        if (isHalf) setGen(other, 1) // step-parent of a half-sibling
      })
    })

    // PARENT-LEVEL collateral only: uncles/aunts = my parents' siblings, with
    // their full descendant subtrees (cousins and below). Half-uncles/aunts and
    // a half-uncle's other parent require the grandparent spine, so they appear
    // only once grandparents are shown (N >= 2).
    myParents.forEach((par) => {
      const grandparents = [parentsOf(par).father, parentsOf(par).mother]
        .filter((g): g is string => !!g && byHandle.has(g))
      grandparents.forEach((gp) => {
        familiesOf(gp).forEach((f) => {
          const coParent = spouseOf(f, gp)
          const isFullFam = !!coParent && grandparents.includes(coParent)
          if (!isFullFam && N < 2) return // half-uncle branch needs the grandparent row
          if (!isFullFam && coParent) setGen(coParent, 2) // step-grandparent (gen 2)
          f.children.forEach((u) => {
            if (!byHandle.has(u) || u === par || gen.has(u)) return
            setGen(u, 1) // uncle / aunt (or half-uncle/aunt)
            addDescendants(u, 1) // their spouses + cousins + below, down to -N
          })
        })
      })
    })

    // direct ancestor spine: grandparents .. great^k-grandparents, up to gen N
    let spine = myParents
    for (let level = 2; level <= N; level++) {
      const next: string[] = []
      spine.forEach((p) => {
        ;[parentsOf(p).father, parentsOf(p).mother].forEach((a) => {
          if (a && byHandle.has(a) && !gen.has(a)) {
            gen.set(a, level)
            next.push(a)
          }
        })
      })
      spine = next
    }

    // `gen` is the membership set (the single source of truth for who renders).
    // `byHandle` is deliberately kept FULL — the layout still has to walk through
    // non-member connectors (e.g. a grandparent that is out of the generation
    // bound) to discover member collateral (uncles via the parent's siblings).
    // So placement is gated on inSet (gen.has), NOT on byHandle: a person whose
    // own subtree falls outside the set (a sibling's spouse/children) is drawn as
    // a leaf, while an uncle keeps the cousins that ARE in the set.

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
      // Only members of the kinship set are returned (e.g. great-uncles, the
      // full siblings of an out-of-set ancestor, are skipped).
      const kids = fam ? fam.children.filter((c) => inSet(c)) : []
      return kids.length ? kids : [personId]
    }

    // ----- (a) Descendant packer (DOWN only) — self-contained Block ---------
    // anchor + spouse-chain on top, descendants packed beneath and centred. A
    // fresh local cursor keeps the block independent so it can be translated.
    const layoutDescendants = (anchorId: string): Block => {
      const build = (personId: string): Block => {
        if (laidOut.has(personId)) return emptyBlock()
        laidOut.add(personId)
        const fams = familiesOf(personId)
          .map((f) => ({ ...f, spouse: f.father === personId ? f.mother : f.father }))
          .filter((f) => (f.spouse && inSet(f.spouse)) || f.children.some((c) => inSet(c)))

        const block = emptyBlock()
        add(block, personId, 0)
        if (fams.length === 0) return block

        // Spouses form a TIGHT chain to the right of the person (each a single
        // SPOUSE_STEP apart). The FIRST marriage's children sit under the couple;
        // LATER marriages' children sit under that spouse. A marriage's slot only
        // widens past SPOUSE_STEP if its children would otherwise collide with the
        // previous marriage's children.
        let chainX = 0 // x of the last card placed in the spouse chain
        let childRight = -Infinity // right edge of the last children group placed
        fams.forEach((f, fi) => {
          const spouseId =
            f.spouse && inSet(f.spouse) && !laidOut.has(f.spouse) ? f.spouse : null
          if (spouseId) laidOut.add(spouseId)

          // Lay this marriage's children out as a group (local), packed tightly.
          const kidBlocks: Block[] = []
          let kc = 0
          f.children.forEach((c) => {
            if (!inSet(c) || laidOut.has(c)) return
            const cb = build(c)
            if (isEmpty(cb)) return
            shift(cb, kc - cb.minX)
            kc = cb.maxX + SIBLING_GAP
            kidBlocks.push(cb)
          })
          const kids = union(...kidBlocks)
          const kidsHalf = isEmpty(kids) ? 0 : (kids.maxX - kids.minX) / 2

          const spouseX = chainX + SPOUSE_STEP
          // Children anchor: under the couple for the first marriage, under the
          // spouse for the rest (when there's no spouse, under the person/slot).
          let anchor = fi === 0 ? (spouseId ? SPOUSE_STEP / 2 : 0) : spouseX
          let shiftBy = 0
          if (!isEmpty(kids) && anchor - kidsHalf < childRight + SIBLING_GAP) {
            shiftBy = childRight + SIBLING_GAP - (anchor - kidsHalf)
          }
          const finalSpouseX = spouseX + (fi === 0 ? 0 : shiftBy)
          anchor += shiftBy

          if (spouseId) add(block, spouseId, finalSpouseX)
          if (!isEmpty(kids)) {
            shift(kids, anchor - (kids.minX + kids.maxX) / 2)
            // The marriage drop descends at the couple midpoint (= the anchor,
            // for a first marriage) and must land on the STRAIGHT part of the
            // child rail — the outer CORNER_R at each end curves down into the
            // outermost child card. Centring uses the kids' BBOX (subtrees and
            // married-ins included), so the outermost child CARD can end up
            // with its corner arc under the anchor, which would force the drop
            // to hug one parent. When that happens the cards make space: slide
            // the whole child group until the straight segment reaches the
            // anchor. Group spacing and the corner radius stay untouched.
            if (fi === 0) {
              const centers = f.children
                .map((c) => kids.xs.get(c))
                .filter((x): x is number => typeof x === 'number')
              if (centers.length > 1) {
                const cMin = Math.min(...centers)
                const cMax = Math.max(...centers)
                const rr = Math.min(CORNER_R, (cMax - cMin) / 2)
                if (anchor > cMax - rr) shift(kids, anchor - (cMax - rr))
                else if (anchor < cMin + rr) shift(kids, anchor - (cMin + rr))
              }
            }
            for (const [h, x] of kids.xs) add(block, h, x)
            childRight = kids.maxX
          }
          chainX = spouseId ? finalSpouseX : Math.max(chainX, anchor)
        })
        return block
      }
      return build(anchorId)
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
    // shared generation row (keeping a SIBLING_GAP — equal sibling spacing).
    // `belowOffset` translates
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
          if (bm !== undefined) need = Math.max(need, x + CARD_W / 2 + SIBLING_GAP - bm)
        } else {
          const bm = bMax.get(g)
          if (bm !== undefined) need = Math.max(need, bm - (x - CARD_W / 2 - SIBLING_GAP))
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
      partnerId: string | null,
      extrasOut: Block[] | null = null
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
      // Units are packed a SIBLING_GAP apart so half-siblings (and their mum)
      // sit as close as the focus person's own siblings — equal spacing.
      const outer = emptyBlock()
      const sibIds: string[] = []
      let uc = side === 'left' ? -CARD_W / 2 - SIBLING_GAP : CARD_W / 2 + SIBLING_GAP
      const placeUnit = (unit: Block) => {
        if (isEmpty(unit)) return
        if (side === 'left') {
          shift(unit, uc - unit.maxX)
          uc = unit.minX - SIBLING_GAP
        } else {
          shift(unit, uc - unit.minX)
          uc = unit.maxX + SIBLING_GAP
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
          if (!inSet(c) || laidOut.has(c)) return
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
        // At the parent level these sit in-band next to the spine. Above it, the
        // caller combs them to the branch-outer side so the primary ancestor
        // couple stays adjacent — so defer the unit instead of placing it.
        if (extrasOut) extrasOut.push(unit)
        else placeUnit(unit)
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
        // Above the parent level the band side is STICKY: the whole paternal
        // branch fans left and the whole maternal branch fans right, regardless
        // of each ancestor's father/mother role in their own couple. Passing
        // `side` as the branch keeps a paternal grandmother's second spouse on
        // the (paternal) left instead of flipping it back toward the centre.
        const up = layoutCouple(father, mother, centroid, band, side)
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
      below: Block,
      branchSide: 'left' | 'right' | null
    ): Block => {
      const fTarget = centerOnX - SPOUSE_STEP / 2
      const mTarget = centerOnX + SPOUSE_STEP / 2
      // At the root's parents (branchSide null) the couple DEFINES the split:
      // father's collateral left, mother's right. Above that the branch side is
      // inherited, so both grandparents fan to the same (branch) side.
      const fSide = branchSide ?? 'left'
      const mSide = branchSide ?? 'right'
      // Above the parent level (branchSide set), defer BOTH grandparents'
      // secondary-spouse families and comb them to the branch-outer side as one
      // group — so the primary ancestor couple stays adjacent rather than being
      // pried apart by an in-band second-spouse family.
      const fExtras: Block[] | null = branchSide ? [] : null
      const mExtras: Block[] | null = branchSide ? [] : null
      const left = inSet(fatherId)
        ? layoutLineage(fatherId, fSide, below, fTarget, motherId, fExtras)
        : emptyBlock()
      const right = inSet(motherId)
        ? layoutLineage(motherId, mSide, below, mTarget, fatherId, mExtras)
        : emptyBlock()

      let couple: Block
      if (!isEmpty(left) && !isEmpty(right)) {
        shift(left, fTarget - left.xs.get(fatherId!)!)
        shift(right, mTarget - right.xs.get(motherId!)!)
        const need = innerOverlap(left, right)
        if (need > 0) {
          shift(left, -need / 2)
          shift(right, need / 2)
        }
        couple = union(left, right)
      } else {
        // Only one parent in the set: centre that band over the children.
        const only = isEmpty(left) ? right : left
        const onlyId = isEmpty(left) ? motherId : fatherId
        if (!isEmpty(only) && onlyId) shift(only, centerOnX - only.xs.get(onlyId)!)
        couple = only
      }

      // Comb the deferred second-spouse families onto the branch-outer side of
      // the (now adjacent) couple, packed a SIBLING_GAP apart, then push the
      // whole group out far enough to clear `below` per row.
      const extras = [...(fExtras ?? []), ...(mExtras ?? [])].filter((u) => !isEmpty(u))
      if (branchSide && extras.length > 0) {
        let cursor = branchSide === 'left' ? couple.minX - SIBLING_GAP : couple.maxX + SIBLING_GAP
        const placedExtras: Block[] = []
        extras.forEach((unit) => {
          if (branchSide === 'left') {
            shift(unit, cursor - unit.maxX)
            cursor = unit.minX - SIBLING_GAP
          } else {
            shift(unit, cursor - unit.minX)
            cursor = unit.maxX + SIBLING_GAP
          }
          placedExtras.push(unit)
        })
        const combed = union(...placedExtras)
        if (!isEmpty(combed) && !isEmpty(below)) {
          const need = clearanceShift(combed, below, 0, branchSide)
          if (need > 0) shift(combed, branchSide === 'left' ? -need : need)
        }
        couple = union(couple, combed)
      }
      return couple
    }

    // ----- 3. Drive the layout from the root --------------------------------
    // Centre block = root (+ spouse + descendants) and root's siblings; the
    // root's parents (and all ancestors) split into left/right bands above.
    const rootDown = layoutDescendants(rootHandle)
    const rootSibs = fullSiblingsOf(rootHandle).filter((s) => s !== rootHandle && !laidOut.has(s))
    let center = rootDown
    if (rootSibs.length > 0) {
      const pieces = [rootDown]
      let cursor = rootDown.maxX + SIBLING_GAP
      rootSibs.forEach((sib) => {
        const sub = layoutDescendants(sib)
        if (isEmpty(sub)) return
        shift(sub, cursor - sub.minX)
        cursor = sub.maxX + SIBLING_GAP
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
      const ancestors = layoutCouple(rootFather, rootMother, childMid, center, null)
      finalBlock = union(center, ancestors)
    }

    // Commit local coordinates to absolute positions (y comes from gen).
    for (const [h, x] of finalBlock.xs) place(h, x)

    // ----- Collect family units for connector drawing ---------------------
    // Only placed (member) people seed connectors. A family endpoint outside the
    // placed set (e.g. a sibling's non-member spouse) is treated as absent, so a
    // child still gets a single-parent drop from the parent the pedigree placed;
    // non-member children are skipped by drawFamilyConnector (it filters by pos).
    const seenFam = new Set<string>()
    const units: FamilyLite[] = []
    placed.forEach((handle) => {
      familiesOf(handle).forEach((f) => {
        const key = f.handle || `${f.father}|${f.mother}`
        if (seenFam.has(key)) return
        seenFam.add(key)
        const fa = f.father && pos.has(f.father) ? f.father : null
        const mo = f.mother && pos.has(f.mother) ? f.mother : null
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
      // A human click almost always travels a few pixels between press and
      // release; d3's default clickDistance of 0 reclassifies that wobble as
      // a pan and swallows the click, which is why targets sometimes took two
      // tries. 8px keeps every real click a click — a deliberate pan moves
      // far more than that before release.
      .clickDistance(8)
      .on('zoom', (event) => {
        // The open "add a relative" ring is a separate layer above the scrim,
        // so it has to be carried by the same transform or it would drift off
        // the card it belongs to as soon as you pan.
        const transform = event.transform.toString()
        g.attr('transform', transform)
        svg.select('#add-ring').attr('transform', transform)
      })
    svg.call(zoom)
    zoomRef.current = zoom

    // Connectors (drawn under the cards).
    units.forEach((u) => drawFamilyConnector(connectorLayer, u, pos))

    // A card shows the "more family up here" stub when it has a parent OR a
    // sibling that exists in the data but isn't on the graph.
    //  - hidden parent: an out-of-set ancestor (an apex grandparent's own
    //    parents) or a married-in spouse whose family we never fan out. Reads
    //    the RAW parent refs so an un-fetched parent still counts as hidden.
    //  - hidden sibling: e.g. a grandparent's other children (grand-uncles/
    //    aunts), which the parent-level kinship rule deliberately excludes even
    //    though the grandparent itself is shown.
    const hasHiddenParents = (handle: string): boolean => {
      const ppf = byHandle.get(handle)?.extended?.primary_parent_family as any
      if (!ppf) return false
      const refs = [
        ppf.father ?? ppf.father_handle ?? ppf.father_ref,
        ppf.mother ?? ppf.mother_handle ?? ppf.mother_ref,
      ]
      return refs.some((ref) => {
        if (!ref) return false
        const resolved = resolveRef(ref)
        return !(resolved && pos.has(resolved))
      })
    }
    const hasHiddenSiblings = (handle: string): boolean => {
      // A person's own primary_parent_family carries the full child_ref_list —
      // i.e. all their siblings, as handle refs, present even when a sibling was
      // never fetched. (Walking back through the parent is unreliable: a
      // non-focus parent's families[].child_ref_list often comes back empty.)
      const ppf = byHandle.get(handle)?.extended?.primary_parent_family as any
      const kids = ppf?.child_ref_list || ppf?.children || []
      return kids.some((c: any) => {
        const ref = typeof c === 'string' ? c : c?.ref || c?.handle
        if (!ref) return false
        const resolved = resolveRef(ref)
        return resolved !== handle && !(resolved && pos.has(resolved))
      })
    }
    const hasHiddenUpward = (handle: string): boolean =>
      hasHiddenParents(handle) || hasHiddenSiblings(handle)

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
        onSetRoot,
        hasHiddenParents: hasHiddenUpward(handle),
        onAdd: canEdit ? () => setAddFor(handle) : undefined,
      })
    })

    // Hand the ghost-ring effect what it needs to draw over this layout.
    layoutRef.current = { pos, byHandle, rootHandle, nameFormat }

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
  }, [people, settings, personId, onPersonSelect, onSetRoot, canEdit])

  // A fresh layout wipes the SVG, so any open ring belongs to the old one.
  useEffect(() => setAddFor(null), [people, settings, personId])

  // ---- The "add a relative" ring ------------------------------------------
  // Drawn as its own layer over the finished chart: the rest of the tree is
  // dimmed and one card is left lit, so the question being asked ("who are we
  // adding, and to whom?") has a single visible answer.
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return
    const svg = d3.select(svgRef.current)
    svg.select('#add-scrim').remove()
    svg.select('#add-ring').remove()

    const layout = layoutRef.current
    if (!addFor || !layout) return
    const xy = layout.pos.get(addFor)
    const person = layout.byHandle.get(addFor)
    if (!xy || !person) return

    // The scrim is a sibling of #chart-content in SCREEN coordinates, sized to
    // the viewport — it used to live inside the zoomed group as a rect padded
    // by 20,000 units so that panning couldn't reach its edge, which worked
    // until you zoomed in: at 3× that rect is over 100,000px across and the
    // browser simply stops painting it, so the dimming vanished exactly when
    // the ring was most in use. A viewport-sized rect can't have that problem.
    const { width, height } = containerRef.current.getBoundingClientRect()
    svg
      .append('rect')
      .attr('id', 'add-scrim')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', width)
      .attr('height', height)
      // Dark enough that the thin connector lines have something to be thin
      // against: at 0.55 the tree behind stayed legible and competed with the
      // ring for the eye, which is the opposite of what a scrim is for.
      .attr('fill', 'rgba(28,22,14,0.72)')
      .style('cursor', 'pointer')
      .on('click', () => setAddFor(null))

    // The ring itself stays in chart coordinates so it sits exactly on the
    // card it belongs to, which means carrying the chart's current zoom.
    const layer = svg
      .append('g')
      .attr('id', 'add-ring')
      .attr('transform', d3.zoomTransform(svgRef.current).toString())

    const offered = offeredRelatives(anchorFromPerson(person))

    // Connectors first, so every card is drawn over the line that reaches it.
    drawGhostConnectors(
      layer.append('g').attr('transform', `translate(${xy.x},${xy.y})`),
      offered
    )

    // The anchor, redrawn undimmed and inert — it is the subject here, not a
    // target, so it carries none of its usual click handlers.
    const anchorCard = layer.append('g').attr('transform', `translate(${xy.x},${xy.y})`)
    renderCard(anchorCard, person, {
      isRoot: addFor === layout.rootHandle,
      nameFormat: layout.nameFormat,
      hasHiddenParents: false,
    })

    // Focus the camera on the person being added to: glide the view until the
    // anchor — and with it every offered ghost — sits centred and fully on
    // screen. Clicking + is the user saying "this person"; the chart sliding
    // them to the middle both confirms the subject and guarantees the ring is
    // never left half off-screen at the edge of the tree. The zoom handler
    // carries #add-ring along, so the open ring glides with the tree.
    const zoomBehavior = zoomRef.current
    if (zoomBehavior) {
      const slots = Object.values(GHOST_SLOT)
      const ringHalfW = Math.max(...slots.map((s) => Math.abs(s.dx))) + GHOST_W / 2
      const ringHalfH = Math.max(...slots.map((s) => Math.abs(s.dy))) + GHOST_H / 2
      const FOCUS_PAD = 48
      // Fit the whole ring with breathing room, but never above 1:1 — cards
      // larger than life-size read as an error, not as focus.
      const scale = Math.min(
        width / ((ringHalfW + FOCUS_PAD) * 2),
        height / ((ringHalfH + FOCUS_PAD) * 2),
        1
      )
      svg
        .transition()
        .duration(420)
        .call(
          zoomBehavior.transform,
          d3.zoomIdentity.translate(width / 2 - xy.x * scale, height / 2 - xy.y * scale).scale(scale)
        )
    }

    offered.forEach((kind) => {
      const slot = GHOST_SLOT[kind]
      const ghost = layer
        .append('g')
        .attr('transform', `translate(${xy.x + slot.dx},${xy.y + slot.dy})`)
      drawGhostCard(ghost, kind, () => {
        setAddFor(null)
        onAddRelative?.(person, kind, (handle) => {
          const known = layout.byHandle.get(handle)
          return known ? getPersonName(known, layout.nameFormat).replace(/,\s*/g, ' ') : ''
        })
      })
    })
  }, [addFor, onAddRelative])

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
        <p>{t('Gathering the family…')}</p>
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

/* ---- Connector lines into the ring -------------------------------------- */
/**
 * Thin lines from the anchor card out to each ghost, in the chart's own
 * connector vocabulary:
 *
 *   parents  — a marriage bar above the card, with a stem down into it
 *   children — a stem down to a child rail, then a drop into each child
 *   siblings — a bracket into the card's left edge (siblings sit in its row)
 *   partner  — a marriage bar straight out to the right
 *
 * Without these the ring was seven cards hovering at arm's length with
 * nothing saying which one they belonged to. The line is what makes it a
 * tree growing rather than a context menu.
 *
 * Coordinates are relative to the anchor's centre; the caller translates.
 */
function drawGhostConnectors(g: d3.Selection<any, any, any, any>, kinds: OfferedKind[]) {
  const has = (kind: OfferedKind) => kinds.includes(kind)
  const stroke = (d: string) =>
    g
      .append('path')
      .attr('d', d)
      .attr('fill', 'none')
      .attr('stroke', GHOST_LINK)
      .attr('stroke-width', GHOST_LINK_W)
      .attr('stroke-linecap', 'round')
      .style('pointer-events', 'none')

  /** A straight run into a corner, a soft turn, and a straight run back out. */
  const elbow = (
    from: [number, number],
    corner: [number, number],
    to: [number, number],
    radius = 14
  ) => {
    const inLen = Math.hypot(corner[0] - from[0], corner[1] - from[1])
    const outLen = Math.hypot(to[0] - corner[0], to[1] - corner[1])
    if (inLen === 0 || outLen === 0) {
      stroke(`M ${from[0]} ${from[1]} L ${to[0]} ${to[1]}`)
      return
    }
    const r = Math.min(radius, inLen, outLen)
    const ax = corner[0] + ((from[0] - corner[0]) / inLen) * r
    const ay = corner[1] + ((from[1] - corner[1]) / inLen) * r
    const bx = corner[0] + ((to[0] - corner[0]) / outLen) * r
    const by = corner[1] + ((to[1] - corner[1]) / outLen) * r
    stroke(
      `M ${from[0]} ${from[1]} L ${ax} ${ay} Q ${corner[0]} ${corner[1]} ${bx} ${by} ` +
        `L ${to[0]} ${to[1]}`
    )
  }

  // Parents: a bar above the card, one riser per offered parent. Only one of
  // the two is offered when the other is already recorded, and a bar with a
  // single riser still reads correctly — it is the same shape, half used.
  const parents = (['father', 'mother'] as const).filter(has)
  if (parents.length > 0) {
    stroke(`M 0 ${-CARD_H / 2} L 0 ${RING.parentBarY}`)
    parents.forEach((kind) =>
      elbow(
        [0, RING.parentBarY],
        [GHOST_SLOT[kind].dx, RING.parentBarY],
        [GHOST_SLOT[kind].dx, GHOST_SLOT[kind].dy + GHOST_H / 2]
      )
    )
  }

  // Children: the chart's child rail, one drop per offered child.
  const children = (['son', 'daughter'] as const).filter(has)
  if (children.length > 0) {
    stroke(`M 0 ${CARD_H / 2} L 0 ${RING.childRailY}`)
    children.forEach((kind) =>
      elbow(
        [0, RING.childRailY],
        [GHOST_SLOT[kind].dx, RING.childRailY],
        [GHOST_SLOT[kind].dx, GHOST_SLOT[kind].dy - GHOST_H / 2]
      )
    )
  }

  // Siblings: a bracket into the card's left edge. They belong to the anchor's
  // parents, not to the anchor — but those parents may not be on the chart at
  // all, so the line that can always be drawn honestly is the one to the
  // person the ring is about.
  const siblings = (['brother', 'sister'] as const).filter(has)
  if (siblings.length > 0) {
    stroke(`M ${-CARD_W / 2} 0 L ${RING.siblingRailX} 0`)
    siblings.forEach((kind) =>
      elbow(
        [GHOST_SLOT[kind].dx + GHOST_W / 2, GHOST_SLOT[kind].dy],
        [RING.siblingRailX, GHOST_SLOT[kind].dy],
        [RING.siblingRailX, 0]
      )
    )
  }

  // Partner: the marriage bar, the same horizontal the chart draws between
  // two spouses.
  if (has('partner')) {
    stroke(`M ${CARD_W / 2} 0 L ${GHOST_SLOT.partner.dx - GHOST_W / 2} 0`)
  }
}

/* ---- The "add a relative" ghost card ------------------------------------ */
/**
 * A dashed, empty version of a person card. Its border carries the gender the
 * relationship implies (a son is blue before he is typed, like every other
 * man in the chart), so the ring is readable at a glance without labels
 * having to say "male" anywhere.
 */
function drawGhostCard(
  g: d3.Selection<any, any, any, any>,
  kind: OfferedKind,
  onPick: () => void
) {
  const female = kind === 'mother' || kind === 'sister' || kind === 'daughter'
  const tint = kind === 'partner' ? '#8a7a5a' : GENDER_COLOR(female ? FEMALE : MALE)
  const left = -GHOST_W / 2
  const top = -GHOST_H / 2

  const caption = relativeLabel(kind)

  g.style('cursor', 'pointer').on('click', (event: MouseEvent) => {
    event.stopPropagation()
    onPick()
  })
  g.append('title').text(caption)

  const card = g
    .append('rect')
    .attr('x', left)
    .attr('y', top)
    .attr('width', GHOST_W)
    .attr('height', GHOST_H)
    .attr('rx', 10)
    .attr('fill', '#ffffff')
    .attr('stroke', tint)
    .attr('stroke-width', 2)
    .attr('stroke-dasharray', '5 4')
    .style('filter', 'drop-shadow(0 3px 10px rgba(28,22,14,0.28))')

  // Muted silhouette — the same portrait art every real card uses.
  const photoCy = top + 30
  const clipId = `ghost-portrait-${kind}`
  g.append('clipPath')
    .attr('id', clipId)
    .append('circle')
    .attr('cx', 0)
    .attr('cy', photoCy)
    .attr('r', 19)
  g.append('image')
    .attr('href', '/vietfam/placeholder-portrait.svg')
    .attr('x', -19)
    .attr('y', photoCy - 20)
    .attr('width', 38)
    .attr('clip-path', `url(#${clipId})`)
    .attr('preserveAspectRatio', 'xMidYMin slice')
    .style('opacity', 0.5)
    .style('pointer-events', 'none')

  const label = (y: number, t: string, size: number, weight: number, fill: string, font: string) =>
    g
      .append('text')
      .attr('x', 0)
      .attr('y', y)
      .attr('text-anchor', 'middle')
      .attr('font-family', font)
      .attr('font-size', `${size}px`)
      .attr('font-weight', weight)
      .attr('fill', fill)
      .style('pointer-events', 'none')
      .text(t)

  // One label, in one language. It used to be two — the English action with
  // its own Vietnamese translation stacked underneath — which read as a
  // rendering bug on a card this size. A long label (Vietnamese runs longer:
  // "Thêm anh / em trai") wraps to a second line instead of being doubled by
  // one, and the block stays vertically centred under the portrait either way.
  const lines = wrapLabel(caption, GHOST_W - 16, 13)
  const blockTop = top + (lines.length > 1 ? 64 : 72)
  lines.forEach((line, index) =>
    label(blockTop + index * 16, line, 13, 600, '#1f1a12', "'Inter', system-ui, sans-serif")
  )

  g.on('mouseenter', () => card.attr('fill', '#fffdf7').attr('stroke-dasharray', null))
  g.on('mouseleave', () => card.attr('fill', '#ffffff').attr('stroke-dasharray', '5 4'))
}

/**
 * Greedy word wrap to at most two lines, sized by an average-glyph estimate.
 *
 * D3 has no text metrics without measuring in the DOM, and the labels are a
 * closed set of seven short strings per language — an estimate that errs
 * generous is enough to keep them off the card border.
 */
function wrapLabel(text: string, maxWidth: number, fontSize: number): string[] {
  const charW = fontSize * 0.58
  const fits = (s: string) => s.length * charW <= maxWidth
  if (fits(text)) return [text]

  const words = text.split(' ')
  let head = words[0] ?? text
  let index = 1
  while (index < words.length && fits(`${head} ${words[index]}`)) {
    head = `${head} ${words[index]}`
    index += 1
  }
  const tail = words.slice(index).join(' ')
  return tail ? [head, tail] : [head]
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
  const railY = parentTop + CHILD_RAIL_DY
  const stroke = (d: string) =>
    layer.append('path').attr('d', d).attr('fill', 'none').attr('stroke', CONNECTOR).attr('stroke-width', 1.5)
  const dashed = (d: string) =>
    layer
      .append('path')
      .attr('d', d)
      .attr('fill', 'none')
      .attr('stroke', CONNECTOR)
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', unit.divorced ? '8,3' : 'none')

  // Marriage bar between two spouses (dashed if divorced). `tapY` is the height
  // the children's rail drops from — it rises with the marriage bar for a
  // reach-over union so the child stem stays attached to it.
  let barLeft = parents[0]!.x
  let barRight = parents[0]!.x
  let tapY = barY
  if (parents.length === 2) {
    const [left, right] = parents[0]!.x <= parents[1]!.x ? [parents[0]!, parents[1]!] : [parents[1]!, parents[0]!]
    barLeft = left.x + CARD_W / 2
    barRight = right.x - CARD_W / 2

    // Other spouse cards sharing this row that sit between the couple: this is a
    // reach-over marriage (the common partner has earlier spouses chained
    // between the two cards). Lift its bar above the adjacent-couple bar and tag
    // it with a small downward T where it passes behind each in-between card.
    const between = [...pos.values()]
      .filter((p) => Math.abs(p.y - left.y) < 1 && p.x > left.x + 1 && p.x < right.x - 1)
      .sort((a, b) => a.x - b.x)

    if (between.length === 0) {
      dashed(`M ${barLeft} ${barY} L ${barRight} ${barY}`)
    } else {
      const raisedY = barY - SPOUSE_RAISE * between.length
      stroke(`M ${barLeft} ${barY} L ${barLeft} ${raisedY}`) // riser at the common partner
      stroke(`M ${barRight} ${raisedY} L ${barRight} ${barY}`) // riser down to the reached spouse

      // The rail is drawn as gap-only segments: it stops at a small T tick just
      // before each in-between spouse card and resumes at the tick just after it,
      // never running behind the card — the line "portals" across, so it never
      // looks like it passes through another spouse.
      const stops = [barLeft]
      between.forEach((p) => {
        stops.push(p.x - CARD_W / 2 - TICK_GAP, p.x + CARD_W / 2 + TICK_GAP)
      })
      stops.push(barRight)
      for (let i = 0; i + 1 < stops.length; i += 2) {
        dashed(`M ${stops[i]} ${raisedY} L ${stops[i + 1]} ${raisedY}`)
      }
      between.forEach((p) => {
        ;[p.x - CARD_W / 2 - TICK_GAP, p.x + CARD_W / 2 + TICK_GAP].forEach((tx) => {
          stroke(`M ${tx} ${raisedY - T_STUB / 2} L ${tx} ${raisedY + T_STUB / 2}`)
        })
      })
      tapY = raisedY
    }
  }

  const kids = unit.children.filter((c) => pos.has(c)).map((c) => pos.get(c)!)
  if (kids.length === 0) return

  const childTopY = kids[0]!.y - CARD_H / 2

  // Descend the child rail from BETWEEN the parents (the marriage-bar centre),
  // NOT from the children's own midpoint. When a child has a wide/asymmetric
  // subtree its card is offset from the couple, so a children-midpoint descent
  // would leave the couple's line dropping off to one side instead of from
  // between the spouses.
  const sorted = kids.slice().sort((a, b) => a.x - b.x)
  const leftX = sorted[0]!.x
  const rightX = sorted[sorted.length - 1]!.x
  const coupleMidX = (barLeft + barRight) / 2
  // Rounded-corner radius of the child rail — needed BEFORE the drop is
  // placed: the outer r px at each end of the rail are the corner arcs, which
  // dip BELOW railY toward the outermost child.
  const r =
    kids.length > 1
      ? Math.min(CORNER_R, (rightX - leftX) / 2, railY < childTopY ? childTopY - railY : CORNER_R)
      : 0
  // Descend from the couple midpoint, but keep the drop WITHIN the STRAIGHT
  // segment of the children's rail [leftX + r, rightX - r] — never inside a
  // corner arc, where the rail has already curved down and a drop ending at
  // railY would hang in the air just above it. (Also keeps the stem from
  // falling into empty space between unrelated cards, which would read as a
  // phantom connector.) When the couple midpoint sits outside the straight
  // segment, the drop slides to its edge and a bridge along the marriage bar
  // keeps it attached to the couple.
  const dropX = Math.max(leftX + r, Math.min(rightX - r, coupleMidX))
  const tapX = Math.max(barLeft, Math.min(barRight, dropX))
  if (tapX !== dropX) stroke(`M ${tapX} ${tapY} L ${dropX} ${tapY}`)
  stroke(`M ${dropX} ${tapY} L ${dropX} ${railY}`)

  if (kids.length === 1) {
    const k = kids[0]!
    stroke(`M ${dropX} ${railY} L ${k.x} ${railY} L ${k.x} ${childTopY}`)
    return
  }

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
  opts: {
    isRoot: boolean
    nameFormat: 'surname-first' | 'given-first'
    onSelect?: (id: string) => void
    onSetRoot?: (id: string) => void
    hasHiddenParents?: boolean
    /** Opens the ring of "add a relative" ghosts around this card. */
    onAdd?: () => void
  }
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
      .attr('stroke', ROOT_RING(person.gender))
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

  // Portrait clipped to a circle, with gender ring.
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

  const photo = getPersonImageUrl(person, 120)
  if (photo) {
    // A real photograph fills the circle from its centre. Gramps thumbnails
    // are fitted to the longest side rather than squared, so the box has to
    // be the circle's and `slice` does the cropping; the placeholder's own
    // framing below would letterbox them. No sepia either — the green dot
    // already says who is living, and tinting a family's actual photograph
    // to make that point twice is not ours to do.
    g.append('image')
      .attr('href', photo)
      .attr('x', cx - photoR)
      .attr('y', photoCy - photoR)
      .attr('width', photoR * 2)
      .attr('height', photoR * 2)
      .attr('preserveAspectRatio', 'xMidYMid slice')
      .attr('clip-path', `url(#${clipId})`)
      .style('pointer-events', 'none')
  } else {
    // The placeholder art is a 200×240 portrait. Frame its head-and-shoulders
    // region into the circle (mapping an art-space focal point to the circle
    // centre) with padding, so the silhouette never gets clipped by the ring.
    const ART_W = 200
    const ART_H = 240
    const frameW = 150 // width of the art region shown across the circle diameter
    const artScale = (photoR * 2) / frameW
    const focalX = 100 // art-space point placed at the circle centre
    const focalY = 130
    g.append('image')
      .attr('href', '/vietfam/placeholder-portrait.svg')
      .attr('x', cx - focalX * artScale)
      .attr('y', photoCy - focalY * artScale)
      .attr('width', ART_W * artScale)
      .attr('height', ART_H * artScale)
      .attr('clip-path', `url(#${clipId})`)
      .style('filter', death ? 'sepia(0.45) saturate(0.9)' : 'none')
      .style('pointer-events', 'none')
  }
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
  const given = parts.length > 1 ? parts.slice(1).join(' ') : parts[0] || t('(Unknown)')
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

  // Dates — YEAR ONLY (the person page / panel has the full dates).
  const yearOf = (d?: string) => d?.match(/\d{4}/)?.[0]
  const birthY = yearOf(getBirthDate(person))
  const deathY = yearOf(death)
  const years = birthY || deathY ? `${birthY ?? '?'}${deathY ? ` – ${deathY}` : ''}` : ''
  text(top + (surname ? 138 : 122), years, 11, 400, '#8a7a5a', "'JetBrains Mono', monospace")

  // Gramps id caption.
  text(top + CARD_H - 14, person.gramps_id, 9, 400, '#b8a684', "'JetBrains Mono', monospace")

  // Hidden-ancestor stubs — a small "ghost couple" (two muted nubs joined by a
  // marriage bar) above the card, shown when this person has parents/ancestors
  // that exist but aren't on the graph. Mirrors the chart's real connector
  // language, inverted. Clicking re-roots here to reveal that branch.
  if (opts.hasHiddenParents) {
    const nubW = 22
    const nubH = 11
    const barY = top - 15
    const stubCx = cx + 37 // pushed well right of the centred parent connector
    const leftCx = stubCx - 16
    const rightCx = stubCx + 16
    const stub = g
      .append('g')
      .attr('class', 'ancestor-stub')
      .style('cursor', opts.onSetRoot && person.gramps_id ? 'pointer' : 'default')
    stub.append('title').text(t('Show this person’s parents / family'))
    const line = (d: string) =>
      stub
        .append('path')
        .attr('d', d)
        .attr('fill', 'none')
        .attr('stroke', CONNECTOR)
        .attr('stroke-width', 1.5)
    line(`M ${stubCx} ${barY} L ${stubCx} ${top}`) // stem down to the card top
    line(`M ${leftCx} ${barY} L ${rightCx} ${barY}`) // marriage bar joining the nubs
    ;[leftCx, rightCx].forEach((ncx) => {
      stub
        .append('rect')
        .attr('class', 'nub')
        .attr('x', ncx - nubW / 2)
        .attr('y', barY - nubH / 2)
        .attr('width', nubW)
        .attr('height', nubH)
        .attr('rx', nubH / 2)
        .attr('fill', '#cabfa8')
        .attr('stroke', '#aa9f86')
        .attr('stroke-width', 1)
    })
    // Transparent hit target spanning both nubs for an easy click.
    stub
      .append('rect')
      .attr('x', leftCx - nubW / 2)
      .attr('y', barY - nubH / 2 - 3)
      .attr('width', rightCx - leftCx + nubW)
      .attr('height', nubH + 6)
      .attr('fill', 'transparent')
      .style('pointer-events', 'all')
    if (opts.onSetRoot && person.gramps_id) {
      stub.on('click', (event: MouseEvent) => {
        event.stopPropagation()
        opts.onSetRoot!(person.gramps_id)
      })
      stub.on('mouseenter', () => stub.selectAll('.nub').attr('fill', gender))
      stub.on('mouseleave', () => stub.selectAll('.nub').attr('fill', '#cabfa8'))
    }
  }

  // "Make focus" button — re-roots the chart on this person so the user can
  // explore relatives hidden by the current layout. Hidden until the card is
  // hovered (keeps the dense chart clean), and never shown on the current root.
  if (opts.onSetRoot && !opts.isRoot && person.gramps_id) {
    const bx = CARD_W / 2 - 16
    const by = top + 16
    const btn = g
      .append('g')
      .attr('class', 'refocus-btn')
      .style('opacity', 0)
      .style('pointer-events', 'none')
      .style('cursor', 'pointer')
    btn.append('title').text(t('Center the tree on this person'))
    btn
      .append('circle')
      .attr('cx', bx)
      .attr('cy', by)
      .attr('r', 13)
      .attr('fill', '#ffffff')
      .attr('stroke', gender)
      .attr('stroke-width', 1.5)
      .style('filter', 'drop-shadow(0 1px 3px rgba(58,48,36,0.18))')
    // Lucide "crown" glyph (24×24 viewBox) scaled into the button.
    const s = 13 / 24
    btn
      .append('path')
      .attr(
        'd',
        'M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 ' +
          '.798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 ' +
          '.798-.519l4.276 3.664a1 1 0 0 0 1.516-.294zM5 21h14'
      )
      .attr('transform', `translate(${bx - 12 * s},${by - 12 * s}) scale(${s})`)
      .attr('fill', 'none')
      .attr('stroke', gender)
      .attr('stroke-width', 2)
      .attr('stroke-linecap', 'round')
      .attr('stroke-linejoin', 'round')
      .style('pointer-events', 'none')
    btn.on('click', (event: MouseEvent) => {
      event.stopPropagation()
      opts.onSetRoot!(person.gramps_id)
    })
    g.on('mouseenter.refocus', () => btn.style('opacity', 1).style('pointer-events', 'all'))
    g.on('mouseleave.refocus', () => btn.style('opacity', 0).style('pointer-events', 'none'))
  }

  // "Add a relative" — a + straddling the bottom edge, the way the eye expects
  // a tree to grow.
  //
  // Styled as a small extra part of the frame, the way MyHeritage does it: a
  // white disc pinned to the bottom border, ringed in the border's own colour
  // and weight, so it reads as the frame swelling into a button rather than
  // as a badge stamped on the card. (Its white fill covers the border segment
  // behind it, which is what makes the frame appear to open around it.) The
  // glyph inside is a quiet gray — always visible, never louder than the
  // person whose card it is.
  if (opts.onAdd) {
    const by = CARD_H / 2
    const plus = g.append('g').attr('class', 'add-relative-btn').style('cursor', 'pointer')
    plus.append('title').text('Add a relative to this person')

    const disc = plus
      .append('circle')
      .attr('cx', 0)
      .attr('cy', by)
      .attr('r', 10)
      .attr('fill', '#ffffff')
      .attr('stroke', gender)
      .attr('stroke-width', 2)

    const arms = [`M -4.5 ${by} L 4.5 ${by}`, `M 0 ${by - 4.5} L 0 ${by + 4.5}`].map((d) =>
      plus
        .append('path')
        .attr('d', d)
        .attr('stroke', '#8b8378')
        .attr('stroke-width', 2)
        .attr('stroke-linecap', 'round')
        .style('pointer-events', 'none')
    )

    // A hit target wider than the glyph — the + is small on a zoomed-out tree.
    plus
      .append('circle')
      .attr('cx', 0)
      .attr('cy', by)
      .attr('r', 17)
      .attr('fill', 'transparent')

    plus.on('click', (event: MouseEvent) => {
      event.stopPropagation()
      opts.onAdd!()
    })
    plus.on('mouseenter', () => {
      disc.attr('fill', gender)
      arms.forEach((arm) => arm.attr('stroke', '#ffffff'))
    })
    plus.on('mouseleave', () => {
      disc.attr('fill', '#ffffff')
      arms.forEach((arm) => arm.attr('stroke', '#8b8378'))
    })
  }
}
