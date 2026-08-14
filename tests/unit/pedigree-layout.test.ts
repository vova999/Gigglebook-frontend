import { describe, expect, it } from 'vitest'
import { packPedigree } from '@/lib/tree/pedigree-layout'

// The live pitches: a person card and the smaller "+ Add …" placeholder.
const PERSON = 84
const PLACEHOLDER = 54

interface Node {
  pitch: number
  kids?: Node[]
}

const pack = (root: Node) =>
  packPedigree(root, { branches: (n) => n.kids, pitch: (n) => n.pitch })

const leaf = (pitch: number): Node => ({ pitch })

describe('packPedigree', () => {
  it('packs leaves in order, each taking its own pitch', () => {
    const a = leaf(PERSON)
    const b = leaf(PERSON)
    const c = leaf(PLACEHOLDER)
    const root: Node = { pitch: PERSON, kids: [a, b, c] }
    const cross = pack(root)
    expect(cross.get(a)).toBe(42)
    expect(cross.get(b)).toBe(126)
    expect(cross.get(c)).toBe(195)
  })

  it('centres a branching node between its first and last branch', () => {
    const a = leaf(PERSON)
    const c = leaf(PLACEHOLDER)
    const root: Node = { pitch: PERSON, kids: [a, leaf(PERSON), c] }
    const cross = pack(root)
    expect(cross.get(root)).toBe((cross.get(a)! + cross.get(c)!) / 2)
  })

  it('guarantees a node its own pitch when its branches are narrower', () => {
    // The I2157 bug: two childless siblings, each holding only an add-slot.
    // Without the guarantee they land 54 apart and their 64px cards overlap.
    const dan: Node = { pitch: PERSON, kids: [leaf(PLACEHOLDER)] }
    const dan2: Node = { pitch: PERSON, kids: [leaf(PLACEHOLDER)] }
    const root: Node = { pitch: PERSON, kids: [dan, dan2] }
    const cross = pack(root)
    expect(cross.get(dan2)! - cross.get(dan)!).toBeGreaterThanOrEqual(PERSON)
  })

  it('centres a narrow branch block inside the node band it widened', () => {
    const slot = leaf(PLACEHOLDER)
    const person: Node = { pitch: PERSON, kids: [slot] }
    const cross = pack(person)
    // One band of PERSON, both centred in it.
    expect(cross.get(person)).toBe(PERSON / 2)
    expect(cross.get(slot)).toBe(PERSON / 2)
  })

  it('keeps a chain of only children in one straight line', () => {
    const grandchild = leaf(PERSON)
    const child: Node = { pitch: PERSON, kids: [grandchild] }
    const root: Node = { pitch: PERSON, kids: [child] }
    const cross = pack(root)
    expect(cross.get(root)).toBe(cross.get(child))
    expect(cross.get(child)).toBe(cross.get(grandchild))
  })

  it('never lets two same-generation cards overlap in a mixed tree', () => {
    // Every shape the descendants chart produces at once: childless people
    // holding an add-slot, a person with real children plus the add-slot,
    // and a bare add-slot for the root.
    const childless1: Node = { pitch: PERSON, kids: [leaf(PLACEHOLDER)] }
    const withKids: Node = {
      pitch: PERSON,
      kids: [leaf(PERSON), leaf(PERSON), leaf(PLACEHOLDER)],
    }
    const childless2: Node = { pitch: PERSON, kids: [leaf(PLACEHOLDER)] }
    const root: Node = {
      pitch: PERSON,
      kids: [childless1, withKids, childless2, leaf(PLACEHOLDER)],
    }
    const cross = pack(root)

    const byDepth = new Map<number, Node[]>()
    const collect = (node: Node, depth: number) => {
      byDepth.set(depth, [...(byDepth.get(depth) ?? []), node])
      node.kids?.forEach((kid) => collect(kid, depth + 1))
    }
    collect(root, 0)

    byDepth.forEach((nodes) => {
      const sorted = [...nodes].sort((a, b) => cross.get(a)! - cross.get(b)!)
      sorted.slice(1).forEach((node, i) => {
        const prev = sorted[i]!
        const minGap = (node.pitch + prev.pitch) / 2
        expect(cross.get(node)! - cross.get(prev)!).toBeGreaterThanOrEqual(minGap)
      })
    })
  })
})
