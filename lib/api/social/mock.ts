/**
 * In-memory mock implementation of the social API. Active when
 * NEXT_PUBLIC_SOCIAL_API_URL is unset. Mutations (compose, reply, heart)
 * update module state so the UI behaves end-to-end; state resets on reload.
 */

import type {
  FeedFilter,
  GioIncense,
  Post,
  PostCreateInput,
  ReactionKind,
  Reply,
  SocialApi,
  SocialProfile,
} from '@/types/social'
import { applyReactionToggle } from './reactions'
import {
  MOCK_ATTENDEES,
  MOCK_INCENSE,
  MOCK_MENTIONS,
  MOCK_NAV_COUNTS,
  MOCK_OFFERINGS,
  MOCK_POSTS,
  MOCK_PRESENCE,
  MOCK_PROFILES,
} from './mock-data'

const LATENCY_MS = 150

function sleep(ms: number = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Deep-ish copy so React Query caches never share references with module state.
function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

let posts: Post[] = clone(MOCK_POSTS)
let incense: GioIncense = clone(MOCK_INCENSE)
let idCounter = 0

function me(): SocialProfile {
  return MOCK_PROFILES.emLinh
}

export const mockSocialApi: SocialApi = {
  async getFeed(params) {
    await sleep()
    let result = posts
    if (params?.person) {
      result = result.filter((p) => p.personHandles?.includes(params.person as string))
    }
    const filter: FeedFilter = params?.filter ?? 'all'
    if (filter === 'replies') {
      result = result.filter((p) => p.replies.some((r) => r.author.isMe))
    } else if (filter !== 'all') {
      result = result.filter((p) => p.kind === filter)
    }
    return clone(result)
  },

  async createPost(input: PostCreateInput) {
    await sleep()
    idCounter += 1
    const post: Post = {
      id: `local-post-${idCounter}`,
      kind: input.kind,
      author: me(),
      topic: input.topic,
      title: input.title,
      body: input.body,
      quote: input.quote,
      photo:
        input.photoSrc || input.photoTone
          ? {
              tone: input.photoTone ?? 'warm',
              src: input.photoSrc,
              caption: input.photoCaption,
            }
          : undefined,
      hearts: 0,
      myHeart: false,
      reactions: [],
      replies: [],
      personHandles: input.personHandles,
      whenLabel: 'just now',
      createdAt: new Date().toISOString(),
    }
    posts = [post, ...posts]
    return clone(post)
  },

  async uploadPhoto(file: File) {
    await sleep()
    // No backend in mock mode — an object URL previews for this session.
    idCounter += 1
    return { id: `local-photo-${idCounter}`, url: URL.createObjectURL(file) }
  },

  async addReply(postId: string, body: string) {
    await sleep()
    const post = posts.find((p) => p.id === postId)
    if (!post) throw new Error('Post not found')
    idCounter += 1
    const reply: Reply = {
      id: `local-reply-${idCounter}`,
      author: me(),
      body,
      reactions: [],
      whenLabel: 'just now',
      createdAt: new Date().toISOString(),
    }
    post.replies = [...post.replies, reply]
    return clone(reply)
  },

  async toggleReaction(subject: 'post' | 'reply', id: string, kind: ReactionKind, on: boolean) {
    await sleep()
    const postId =
      subject === 'post' ? id : posts.find((p) => p.replies.some((r) => r.id === id))?.id
    const post = postId ? posts.find((p) => p.id === postId) : undefined
    if (!post || !postId) throw new Error(subject === 'post' ? 'Post not found' : 'Reply not found')
    posts =
      applyReactionToggle(posts, {
        postId,
        replyId: subject === 'reply' ? id : undefined,
        kind,
        on,
      }) ?? posts
    const updated = posts.find((p) => p.id === postId)!
    const reactions =
      subject === 'post' ? updated.reactions : updated.replies.find((r) => r.id === id)!.reactions
    return clone({ reactions })
  },

  async getMyProfile() {
    await sleep()
    return clone(me())
  },

  async getPresence() {
    await sleep()
    return clone(MOCK_PRESENCE)
  },

  async getMentions() {
    await sleep()
    return clone(MOCK_MENTIONS)
  },

  async getGioOfferings() {
    await sleep()
    return clone(MOCK_OFFERINGS)
  },

  async getGioAttendees() {
    await sleep()
    return clone(MOCK_ATTENDEES)
  },

  async getGioIncense() {
    await sleep()
    return clone(incense)
  },

  async setGioIncense(_handle: string, _year: number, lit: boolean) {
    await sleep()
    if (lit !== incense.mine) {
      const others = incense.profiles.filter((p) => !p.isMe)
      incense = {
        profiles: lit ? [me(), ...others] : others,
        moreCount: incense.moreCount,
        label: (lit ? ['you', ...others.map((p) => p.displayName)] : others.map((p) => p.displayName)).join(', '),
        mine: lit,
      }
    }
    return clone(incense)
  },

  async getNavCounts() {
    await sleep()
    return clone(MOCK_NAV_COUNTS)
  },

  async getNotificationsSummary() {
    await sleep()
    return { unread: MOCK_MENTIONS.length }
  },
}
