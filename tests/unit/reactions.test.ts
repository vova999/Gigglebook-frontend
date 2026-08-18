import { describe, expect, it } from 'vitest'
import { applyReactionToggle } from '@/lib/api/social/reactions'
import type { Post, ReactionSummary } from '@/types/social'

function post(overrides: Partial<Post> = {}): Post {
  return {
    id: 'p1',
    kind: 'memory',
    author: { id: 'a', displayName: 'A', kinLabel: '' },
    hearts: 0,
    myHeart: false,
    reactions: [],
    replies: [],
    whenLabel: 'now',
    createdAt: '2026-08-01T10:00:00Z',
    ...overrides,
  }
}

const r = (kind: ReactionSummary['kind'], count: number, mine = false): ReactionSummary => ({
  kind,
  count,
  mine,
})

describe('applyReactionToggle', () => {
  it('appends a fresh kind in curated order', () => {
    const out = applyReactionToggle([post({ reactions: [r('flower', 2)] })], {
      postId: 'p1',
      kind: 'incense',
      on: true,
    })!
    expect(out[0]!.reactions).toEqual([r('incense', 1, true), r('flower', 2)])
  })

  it('increments and marks mine on an existing kind', () => {
    const out = applyReactionToggle([post({ reactions: [r('pray', 3)] })], {
      postId: 'p1',
      kind: 'pray',
      on: true,
    })!
    expect(out[0]!.reactions).toEqual([r('pray', 4, true)])
  })

  it('decrements on removal and drops the kind at zero', () => {
    const two = applyReactionToggle([post({ reactions: [r('cry', 2, true)] })], {
      postId: 'p1',
      kind: 'cry',
      on: false,
    })!
    expect(two[0]!.reactions).toEqual([r('cry', 1)])
    const zero = applyReactionToggle([post({ reactions: [r('cry', 1, true)] })], {
      postId: 'p1',
      kind: 'cry',
      on: false,
    })!
    expect(zero[0]!.reactions).toEqual([])
  })

  it('is a no-op when the toggle repeats the current state (double fire)', () => {
    const input = [post({ reactions: [r('laugh', 1, true)] })]
    const on = applyReactionToggle(input, { postId: 'p1', kind: 'laugh', on: true })!
    expect(on[0]).toBe(input[0])
    const off = applyReactionToggle(input, { postId: 'p1', kind: 'flower', on: false })!
    expect(off[0]).toBe(input[0])
  })

  it('keeps the deprecated hearts/myHeart mirror in sync for heart toggles only', () => {
    const hearted = applyReactionToggle([post({ reactions: [r('heart', 4)], hearts: 4 })], {
      postId: 'p1',
      kind: 'heart',
      on: true,
    })!
    expect(hearted[0]).toMatchObject({ hearts: 5, myHeart: true })
    const flowered = applyReactionToggle([post({ hearts: 4 })], {
      postId: 'p1',
      kind: 'flower',
      on: true,
    })!
    expect(flowered[0]).toMatchObject({ hearts: 4, myHeart: false })
  })

  it('targets a reply when replyId is set, leaving the post reactions alone', () => {
    const input = [
      post({
        reactions: [r('heart', 1)],
        replies: [
          {
            id: 'rep1',
            author: { id: 'b', displayName: 'B', kinLabel: '' },
            body: 'x',
            reactions: [],
            whenLabel: 'now',
            createdAt: '2026-08-01T11:00:00Z',
          },
        ],
      }),
    ]
    const out = applyReactionToggle(input, {
      postId: 'p1',
      replyId: 'rep1',
      kind: 'laugh',
      on: true,
    })!
    expect(out[0]!.replies[0]!.reactions).toEqual([r('laugh', 1, true)])
    expect(out[0]!.reactions).toEqual([r('heart', 1)])
  })

  it('leaves other posts untouched and passes undefined through', () => {
    const other = post({ id: 'p2' })
    const out = applyReactionToggle([post(), other], { postId: 'p1', kind: 'pray', on: true })!
    expect(out[1]).toBe(other)
    expect(
      applyReactionToggle(undefined, { postId: 'p1', kind: 'pray', on: true })
    ).toBeUndefined()
  })
})
