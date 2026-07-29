/**
 * Real social adapter — talks to the separate vietfam-social service
 * (FastAPI). Auth: the same Gramps Web JWT, kept fresh via
 * ensureFreshAccessToken (refresh always goes to the Gramps host).
 *
 * MVP surface: feed, posts, replies, hearts, own profile. Everything else
 * (presence, mentions, giỗ offerings, nav counts, notifications) delegates
 * to the mock adapter until those backend phases land.
 */

import type {
  FeedFilter,
  Post,
  PostCreateInput,
  Reply,
  SocialApi,
  SocialProfile,
} from '@/types/social'
import { ensureFreshAccessToken, refreshAccessToken } from '@/lib/auth/refresh'
import { mockSocialApi } from './mock'

// Read directly from env (not from ./index) to avoid a circular import.
const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

async function socialFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const doFetch = async (token: string | null) => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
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
    return page.items
  },

  async createPost(input: PostCreateInput) {
    return socialFetch<Post>('/v1/posts', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  async addReply(postId: string, body: string) {
    return socialFetch<Reply>(`/v1/posts/${postId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    })
  },

  async toggleHeart(postId: string, on: boolean) {
    return socialFetch<{ hearts: number; myHeart: boolean }>(`/v1/posts/${postId}/heart`, {
      method: on ? 'PUT' : 'DELETE',
    })
  },

  async getMyProfile(): Promise<SocialProfile> {
    return socialFetch<SocialProfile>('/v1/me/profile')
  },

  // ---- not yet implemented by the backend: delegate to mock ----
  getPresence: () => mockSocialApi.getPresence(),
  getMentions: () => mockSocialApi.getMentions(),
  getGioOfferings: (handle, year) => mockSocialApi.getGioOfferings(handle, year),
  getGioAttendees: (handle, year) => mockSocialApi.getGioAttendees(handle, year),
  getNavCounts: () => mockSocialApi.getNavCounts(),
  getNotificationsSummary: () => mockSocialApi.getNotificationsSummary(),
}
