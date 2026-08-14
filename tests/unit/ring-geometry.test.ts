import { describe, expect, it } from 'vitest'
import type { OfferedKind } from '@/lib/tree/add-relative'
import {
  anchorBox,
  clearance,
  GHOST,
  ghostBox,
  MIN_CLEARANCE,
  ringGeometry,
} from '@/lib/tree/ring-geometry'

const KINDS: OfferedKind[] = [
  'father',
  'mother',
  'brother',
  'sister',
  'partner',
  'son',
  'daughter',
]

/** The card size the relationship chart actually draws with. */
const CARD = { w: 138, h: 178 }

describe('ring-geometry', () => {
  it('keeps every pair of ghosts clear of each other', () => {
    const geometry = ringGeometry(CARD)
    const touching: string[] = []

    KINDS.forEach((a, i) =>
      KINDS.slice(i + 1).forEach((b) => {
        const gap = clearance(ghostBox(geometry, a), ghostBox(geometry, b))
        if (gap < MIN_CLEARANCE) touching.push(`${a}/${b} = ${gap}`)
      })
    )

    expect(touching).toEqual([])
  })

  it('keeps every ghost clear of the anchor card', () => {
    const geometry = ringGeometry(CARD)
    const anchor = anchorBox(CARD)

    KINDS.forEach((kind) => {
      expect(clearance(ghostBox(geometry, kind), anchor)).toBeGreaterThanOrEqual(MIN_CLEARANCE)
    })
  })

  // The bug this file exists for: "Add sister" sat on top of "Add son",
  // because the sibling flank reached down into the child row.
  it('keeps the sibling flank inside the band between the parent and child rows', () => {
    const geometry = ringGeometry(CARD)
    const sister = ghostBox(geometry, 'sister')
    const son = ghostBox(geometry, 'son')
    const brother = ghostBox(geometry, 'brother')
    const father = ghostBox(geometry, 'father')

    expect(sister.bottom).toBeLessThan(son.top)
    expect(brother.top).toBeGreaterThan(father.bottom)
  })

  it('holds the no-overlap rule at other card sizes', () => {
    ;[
      { w: 100, h: 120 },
      { w: 138, h: 178 },
      { w: 200, h: 260 },
    ].forEach((card) => {
      const geometry = ringGeometry(card)
      const boxes = [...KINDS.map((kind) => ghostBox(geometry, kind)), anchorBox(card)]
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => {
          expect(clearance(a, b)).toBeGreaterThanOrEqual(MIN_CLEARANCE)
        })
      )
    })
  })

  it('runs its rails between the card edge and the ghosts they serve', () => {
    const geometry = ringGeometry(CARD)
    const anchor = anchorBox(CARD)

    // The parent bar sits above the card and below the parent ghosts…
    expect(geometry.parentBarY).toBeLessThan(anchor.top)
    expect(geometry.parentBarY).toBeGreaterThan(ghostBox(geometry, 'father').bottom)
    // …the child rail below the card and above the child ghosts…
    expect(geometry.childRailY).toBeGreaterThan(anchor.bottom)
    expect(geometry.childRailY).toBeLessThan(ghostBox(geometry, 'son').top)
    // …and the sibling rail between the card's left edge and the siblings.
    expect(geometry.siblingRailX).toBeLessThan(anchor.left)
    expect(geometry.siblingRailX).toBeGreaterThan(ghostBox(geometry, 'brother').right)
  })

  it('sizes ghosts smaller than a real card, so the ring reads as an offer', () => {
    expect(GHOST.w).toBeLessThan(CARD.w)
    expect(GHOST.h).toBeLessThan(CARD.h)
  })
})
