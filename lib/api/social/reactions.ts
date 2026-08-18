/**
 * Optimistic per-emoji toggle, shared by the React Query hooks and the mock
 * adapter. Pure: returns a new array, or the input untouched when the toggle
 * is a no-op (double-fire, or turning off a reaction that isn't there).
 */

import { REACTION_KINDS, type Post, type ReactionKind, type ReactionSummary } from '@/types/social'

export interface ReactionToggle {
  postId: string
  /** When set, the toggle applies to this reply instead of the post. */
  replyId?: string
  kind: ReactionKind
  on: boolean
}

function toggleIn(
  reactions: ReactionSummary[],
  kind: ReactionKind,
  on: boolean
): ReactionSummary[] | null {
  const entry = reactions.find((r) => r.kind === kind)
  if (on === Boolean(entry?.mine)) return null
  if (!entry) {
    return [...reactions, { kind, count: 1, mine: true }].sort(
      (a, b) => REACTION_KINDS.indexOf(a.kind) - REACTION_KINDS.indexOf(b.kind)
    )
  }
  const count = entry.count + (on ? 1 : -1)
  if (count <= 0) return reactions.filter((r) => r.kind !== kind)
  return reactions.map((r) => (r.kind === kind ? { ...r, count, mine: on } : r))
}

export function applyReactionToggle<P extends Post>(
  posts: P[] | undefined,
  vars: ReactionToggle
): P[] | undefined {
  if (!posts) return posts
  return posts.map((post) => {
    if (post.id !== vars.postId) return post
    if (vars.replyId) {
      let changed = false
      const replies = post.replies.map((reply) => {
        if (reply.id !== vars.replyId) return reply
        const next = toggleIn(reply.reactions, vars.kind, vars.on)
        if (!next) return reply
        changed = true
        return { ...reply, reactions: next }
      })
      return changed ? { ...post, replies } : post
    }
    const next = toggleIn(post.reactions, vars.kind, vars.on)
    if (!next) return post
    if (vars.kind !== 'heart') return { ...post, reactions: next }
    // The deprecated mirror fields stay coherent while they exist.
    const heart = next.find((r) => r.kind === 'heart')
    return { ...post, reactions: next, hearts: heart?.count ?? 0, myHeart: Boolean(heart?.mine) }
  })
}
