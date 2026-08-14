/**
 * Cross-axis packing for the pedigree charts (ancestors, descendants).
 *
 * The rule both charts share: leaves take space in order, and every branching
 * node sits at the midpoint of its first and last branch. The rule alone has
 * a hole that only arithmetic catches: a node whose branches need LESS space
 * than its own card does gets squeezed. The live case was a childless person
 * in the descendants chart — their only branch is the small "+ Add child"
 * slot (54 units), but their own card needs 84, so two such siblings landed
 * 54 apart and their cards overlapped by ten pixels.
 *
 * The guarantee this module adds: every node's subtree occupies at least the
 * node's own pitch, with narrower branch blocks centred inside that band.
 * `tests/unit/pedigree-layout.test.ts` asserts it.
 */

export interface PackOptions<T> {
  /** The branches a node spreads into: parents (ancestors) or children (descendants). */
  branches: (node: T) => readonly T[] | undefined
  /** Cross-axis space this node's own card needs. */
  pitch: (node: T) => number
}

/**
 * Assign every node in the tree a centre position along the cross axis
 * (the vertical when a chart flows left-to-right, the horizontal when it
 * flows top-to-bottom). Positions start at half the first leaf's pitch.
 */
export function packPedigree<T>(root: T, options: PackOptions<T>): Map<T, number> {
  const { branches, pitch } = options
  const cross = new Map<T, number>()

  const shift = (node: T, delta: number) => {
    cross.set(node, cross.get(node)! + delta)
    branches(node)?.forEach((branch) => shift(branch, delta))
  }

  let cursor = 0
  const pack = (node: T): number => {
    const kids = branches(node)
    const start = cursor
    const need = pitch(node)
    if (kids && kids.length > 0) {
      const positions = kids.map(pack)
      let centre = (positions[0]! + positions[positions.length - 1]!) / 2
      const used = cursor - start
      if (used < need) {
        // The branches fit inside the node's own band: centre them in it
        // rather than letting the next sibling close in on the node's card.
        const delta = (need - used) / 2
        kids.forEach((kid) => shift(kid, delta))
        centre += delta
        cursor = start + need
      }
      cross.set(node, centre)
      return centre
    }
    cross.set(node, start + need / 2)
    cursor = start + need
    return start + need / 2
  }

  pack(root)
  return cross
}
