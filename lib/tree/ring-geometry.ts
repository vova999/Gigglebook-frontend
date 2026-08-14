/**
 * Where the "add a relative" ghost cards sit around the person you clicked.
 *
 * Parents above, children below, siblings to the left, partner to the right —
 * the same directions the chart already uses for those relationships, so the
 * ring needs no legend.
 *
 * This lives apart from the chart because the spacing had a bug that only
 * arithmetic can catch: every neighbouring pair used to clear each other by
 * about a pixel, which the cards' drop shadows then ate, and "Add sister"
 * appeared to sit on top of "Add son". Hand-placed offsets in a 1,400-line D3
 * file are exactly the kind of thing nobody re-checks. Here the offsets are
 * derived from two gaps, and `tests/unit/ring-geometry.test.ts` asserts that
 * no two boxes in the ring — including the anchor card — come closer than
 * MIN_CLEARANCE, at any card size.
 *
 * The layout rule that makes it work: the parent/child ghosts occupy two
 * COLUMNS straddling the centre line, and the sibling/partner ghosts occupy
 * two FLANKS. A flank ghost is placed clear of the anchor card horizontally,
 * and the sibling pair is stacked tightly enough to stay inside the vertical
 * band between the parent row and the child row — so where a flank and a
 * column do overlap horizontally, they never overlap vertically.
 */

import type { OfferedKind } from './add-relative'

/** A ghost card: smaller than a real one, so a ring reads as an invitation. */
export const GHOST = { w: 132, h: 116 }

/** Clear space between the anchor card and a ghost beside it. */
export const GHOST_GAP = 56
/** Clear space between two ghosts sharing a row or a column. */
export const GHOST_PAIR_GAP = 16
/** Clear space between the anchor card and the parent / child ghost rows. */
export const GHOST_ROW_GAP = 74
/** No two boxes in the ring may come closer than this. */
export const MIN_CLEARANCE = 12

export interface Offset {
  dx: number
  dy: number
}

export interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

export interface RingGeometry {
  /** Ghost centre offsets from the anchor card's centre. */
  slot: Record<OfferedKind, Offset>
  /** Marriage bar the parent ghosts hang from. */
  parentBarY: number
  /** Child rail the child ghosts drop from. */
  childRailY: number
  /** Vertical rail the sibling ghosts bracket into. */
  siblingRailX: number
}

export function ringGeometry(card: { w: number; h: number }): RingGeometry {
  // Two columns straddling the centre line, one pair-gap apart.
  const colDx = GHOST.w / 2 + GHOST_PAIR_GAP / 2
  // Two flanks, clear of the card's sides.
  const sideDx = card.w / 2 + GHOST_GAP + GHOST.w / 2
  // Brother above the centre line, sister below, one pair-gap apart.
  const sideDy = GHOST.h / 2 + GHOST_PAIR_GAP / 2

  // The parent and child rows sit a comfortable gap below/above the card —
  // but the sibling flank reaches further down the page than the card does
  // (two stacked ghosts are taller than one person card), so the row has to
  // clear the FLANK too. Forgetting that is the original bug: on the live
  // card size the two missed each other by a pixel, and the drop shadows
  // made it look like an overlap. Whichever constraint binds, wins.
  const siblingReach = sideDy + GHOST.h / 2
  const rowDy = Math.max(
    card.h / 2 + GHOST_ROW_GAP + GHOST.h / 2,
    siblingReach + MIN_CLEARANCE + GHOST.h / 2
  )

  return {
    slot: {
      father: { dx: -colDx, dy: -rowDy },
      mother: { dx: colDx, dy: -rowDy },
      brother: { dx: -sideDx, dy: -sideDy },
      sister: { dx: -sideDx, dy: sideDy },
      partner: { dx: sideDx, dy: 0 },
      son: { dx: -colDx, dy: rowDy },
      daughter: { dx: colDx, dy: rowDy },
    },
    // The rails sit midway between the card edge and the ghost row, so the
    // connector reads as one bus rather than as a line grazing a card.
    parentBarY: -(card.h / 2 + GHOST_ROW_GAP / 2),
    childRailY: card.h / 2 + GHOST_ROW_GAP / 2,
    siblingRailX: -(card.w / 2 + GHOST_GAP / 2),
  }
}

/** The box a ghost occupies, in anchor-centred coordinates. */
export function ghostBox(geometry: RingGeometry, kind: OfferedKind): Box {
  const { dx, dy } = geometry.slot[kind]
  return {
    left: dx - GHOST.w / 2,
    right: dx + GHOST.w / 2,
    top: dy - GHOST.h / 2,
    bottom: dy + GHOST.h / 2,
  }
}

/** The anchor card's own box, in the same coordinates. */
export function anchorBox(card: { w: number; h: number }): Box {
  return { left: -card.w / 2, right: card.w / 2, top: -card.h / 2, bottom: card.h / 2 }
}

/**
 * Clear space between two boxes: positive when they are apart, negative by
 * the depth of the intrusion when they overlap. Boxes that overlap on one
 * axis only are still apart — that is the whole trick the ring relies on.
 */
export function clearance(a: Box, b: Box): number {
  const dx = Math.max(a.left - b.right, b.left - a.right)
  const dy = Math.max(a.top - b.bottom, b.top - a.bottom)
  return Math.max(dx, dy)
}
