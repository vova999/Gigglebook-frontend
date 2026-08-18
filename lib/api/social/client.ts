/**
 * Real social adapter — talks to the separate vietfam-social service
 * (FastAPI). Auth: the same Gramps Web JWT, kept fresh via
 * ensureFreshAccessToken (refresh always goes to the Gramps host).
 *
 * Implemented for real: feed, posts, replies, emoji reactions, own profile,
 * photo upload, notifications, mentions, presence, giỗ offerings, attendees
 * & incense. Still mock: nav counts (no backend yet).
 */

import type {
  FeedFilter,
  GioAttendees,
  GioIncense,
  GioOffering,
  MentionItem,
  NotificationsSummary,
  Post,
  PostCreateInput,
  PresenceEntry,
  ReactionSummary,
  Reply,
  SocialApi,
  SocialProfile,
  UploadedPhoto,
} from '@/types/social'
import { ensureFreshAccessToken, refreshAccessToken } from '@/lib/auth/refresh'
import { mediaUrl } from './media-url'
import { mockSocialApi } from './mock'

// Read directly from env (not from ./index) to avoid a circular import.
const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

async function socialFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const doFetch = async (token: string | null) => {
    const headers: Record<string, string> = {
      // FormData must set its own multipart boundary — no manual content-type.
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init.headers as Record<string, string> | undefined),
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
    return fetch(`${BASE_URL}${path}`, { ...init, headers })
  }

  let response = await doFetch(await ensureFreshAccessToken())

  if (response.status === 401) {
    const newToken = await refreshAccessToken()
    if (newToken) {
      response = await doFetch(newToken)
    }
  }

  if (!response.ok) {
    const detail = await response
      .json()
      .then((d) => d?.detail)
      .catch(() => undefined)
    throw new Error(
      typeof detail === 'string' ? detail : `Social API error ${response.status} on ${path}`
    )
  }

  return (await response.json()) as T
}

/** Uploaded photos come back as "/media/…" — point them at the social host. */
export function absolutize(post: Post): Post {
  const src = mediaUrl(post.photo?.src)
  if (post.photo && src && src !== post.photo.src) {
    return { ...post, photo: { ...post.photo, src } }
  }
  return post
}

export const realSocialApi: SocialApi = {
  async getFeed(params) {
    const filter: FeedFilter = params?.filter ?? 'all'
    const query = new URLSearchParams()
    if (params?.person) query.set('person', params.person)
    if (filter === 'replies') {
      query.set('mineReplied', 'true')
    } else if (filter !== 'all') {
      query.set('kind', filter)
    }
    const qs = query.toString()
    const page = await socialFetch<{ items: Post[] }>(`/v1/feed${qs ? `?${qs}` : ''}`)
    return page.items.map(absolutize)
  },

  async createPost(input: PostCreateInput) {
    return absolutize(
      await socialFetch<Post>('/v1/posts', {
        method: 'POST',
        body: JSON.stringify(input),
      })
    )
  },

  async uploadPhoto(file: File): Promise<UploadedPhoto> {
    const form = new FormData()
    form.append('file', file)
    return socialFetch<UploadedPhoto>('/v1/media', { method: 'POST', body: form })
  },

  async addReply(postId: string, body: string) {
    return socialFetch<Reply>(`/v1/posts/${postId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    })
  },

  async toggleReaction(subject, id, kind, on) {
    const base = subject === 'post' ? 'posts' : 'replies'
    return socialFetch<{ reactions: ReactionSummary[] }>(`/v1/${base}/${id}/reactions/${kind}`, {
      method: on ? 'PUT' : 'DELETE',
    })
  },

  async getMyProfile(): Promise<SocialProfile> {
    return socialFetch<SocialProfile>('/v1/me/profile')
  },

  async getMentions(): Promise<MentionItem[]> {
    return socialFetch<MentionItem[]>('/v1/me/mentions')
  },

  async getNotificationsSummary(): Promise<NotificationsSummary> {
    return socialFetch<NotificationsSummary>('/v1/me/notifications/summary')
  },

  async getGioOfferings(handle: string, year: number): Promise<GioOffering[]> {
    return socialFetch<GioOffering[]>(
      `/v1/gio/${encodeURIComponent(handle)}/offerings?year=${year}`
    )
  },

  async getGioAttendees(handle: string, year: number): Promise<GioAttendees> {
    return socialFetch<GioAttendees>(
      `/v1/gio/${encodeURIComponent(handle)}/attendees?year=${year}`
    )
  },

  async getGioIncense(handle: string, year: number): Promise<GioIncense> {
    return socialFetch<GioIncense>(`/v1/gio/${encodeURIComponent(handle)}/incense?year=${year}`)
  },

  async setGioIncense(handle: string, year: number, lit: boolean): Promise<GioIncense> {
    return socialFetch<GioIncense>(`/v1/gio/${encodeURIComponent(handle)}/incense`, {
      method: 'PUT',
      body: JSON.stringify({ year, lit }),
    })
  },

  async getPresence(): Promise<PresenceEntry[]> {
    return socialFetch<PresenceEntry[]>('/v1/presence')
  },

  // ---- not yet implemented by the backend: delegate to mock ----
  // Counts only, and no name or face among them — unlike presence, which
  // used to arrive here as four invented relatives with cities and moods,
  // printed above the feed as the family who were "here today".
  getNavCounts: () => mockSocialApi.getNavCounts(),
}
