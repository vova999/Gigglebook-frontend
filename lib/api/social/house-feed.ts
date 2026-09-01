/**
 * House-scoped social calls — the feed layer of "all your families in one
 * stream" (the Facebook-home model). Every function talks to vietfam-social
 * ON BEHALF OF ONE HOUSE, with that house's own token, whether or not it is
 * the active one. The social backend scopes everything by the tree claim in
 * the token, so a house's feed never needs the app to context-switch.
 *
 * Interactions follow the same rule: a heart or reply on a post from Nhà
 * Ngoại is sent with Nhà Ngoại's token, even while Nhà Nội is active.
 *
 * Without a configured social backend the active house falls back to the
 * mock adapter (design mode); non-active houses simply contribute nothing.
 */

import type {
  FeedFilter,
  Post,
  PostCreateInput,
  ReactionKind,
  ReactionSummary,
  Reply,
  UploadedPhoto,
} from '@/types/social'
import { ensureFreshHouseToken } from '@/lib/auth/refresh'
import { getActiveHouse, touchHouse, type HouseSession } from '@/lib/auth/sessions'
import { getSocialApi } from '@/lib/api/social'
import { absolutize } from './client'
import { t } from '@/lib/i18n'

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

/** A post tagged with the house it lives in. */
export interface HousePost extends Post {
  houseId: string
  houseLabel: string
}

function isActive(house: HouseSession): boolean {
  return getActiveHouse()?.id === house.id
}

export async function houseSocialFetch<T>(
  house: HouseSession,
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const token = await ensureFreshHouseToken(house)
  if (!token) {
    throw new Error(t('{family}: session expired', { family: house.label }))
  }
  const headers: Record<string, string> = {
    ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(init.headers as Record<string, string> | undefined),
    Authorization: `Bearer ${token}`,
  }
  const response = await fetch(`${BASE_URL}${path}`, { ...init, headers })
  if (!response.ok) {
    const detail = await response
      .json()
      .then((d) => d?.detail)
      .catch(() => undefined)
    throw new Error(
      typeof detail === 'string' ? detail : `House ${house.label}: HTTP ${response.status} on ${path}`
    )
  }
  touchHouse(house.id)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

/** Tag posts with their house so the merged stream knows where each belongs. */
function tag(posts: Post[], house: HouseSession): HousePost[] {
  return posts.map((post) => ({ ...post, houseId: house.id, houseLabel: house.label }))
}

/**
 * One house's feed, fetched with its own token. Throws when the house can't
 * be reached — callers surface that loudly (a shorter feed must never look
 * complete).
 */
export interface HouseFeedQuery {
  filter?: FeedFilter
  /** One person's wall. */
  person?: string
  /** One chi's memories only — a seat in it is required, or the house answers 403. */
  branch?: string
}

export async function fetchHouseFeed(
  house: HouseSession,
  filterOrQuery: FeedFilter | HouseFeedQuery = 'all',
  person?: string
): Promise<HousePost[]> {
  const wanted: HouseFeedQuery =
    typeof filterOrQuery === 'string' ? { filter: filterOrQuery, person } : filterOrQuery
  const filter = wanted.filter ?? 'all'
  if (!BASE_URL) {
    // Design mode: the mock knows only "the" family — the active house — and no chi.
    return isActive(house)
      ? tag(await getSocialApi().getFeed({ filter, person: wanted.person }), house)
      : []
  }
  const query = new URLSearchParams()
  if (filter === 'replies') query.set('mineReplied', 'true')
  else if (filter !== 'all') query.set('kind', filter)
  if (wanted.person) query.set('person', wanted.person)
  if (wanted.branch) query.set('branch', wanted.branch)
  const qs = query.toString()
  const page = await houseSocialFetch<{ items: Post[] }>(
    house,
    `/v1/feed${qs ? `?${qs}` : ''}`
  )
  return tag(page.items.map(absolutize), house)
}

export async function createHousePost(
  house: HouseSession,
  input: PostCreateInput
): Promise<Post> {
  if (!BASE_URL) return getSocialApi().createPost(input)
  return absolutize(
    await houseSocialFetch<Post>(house, '/v1/posts', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  )
}

export async function uploadHousePhoto(house: HouseSession, file: File): Promise<UploadedPhoto> {
  if (!BASE_URL) return getSocialApi().uploadPhoto(file)
  const form = new FormData()
  form.append('file', file)
  return houseSocialFetch<UploadedPhoto>(house, '/v1/media', { method: 'POST', body: form })
}

export async function addHouseReply(
  house: HouseSession,
  postId: string,
  body: string
): Promise<Reply> {
  if (!BASE_URL) return getSocialApi().addReply(postId, body)
  return houseSocialFetch<Reply>(house, `/v1/posts/${postId}/replies`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  })
}

export async function toggleHouseReaction(
  house: HouseSession,
  subject: 'post' | 'reply',
  id: string,
  kind: ReactionKind,
  on: boolean
): Promise<{ reactions: ReactionSummary[] }> {
  if (!BASE_URL) return getSocialApi().toggleReaction(subject, id, kind, on)
  const base = subject === 'post' ? 'posts' : 'replies'
  return houseSocialFetch<{ reactions: ReactionSummary[] }>(
    house,
    `/v1/${base}/${id}/reactions/${kind}`,
    { method: on ? 'PUT' : 'DELETE' }
  )
}

/**
 * Merge per-house feeds into one stream, newest first. Pure — unit tested.
 * Ties (identical timestamps) break by house label then id so the order is
 * stable across refetches.
 */
export function mergePosts(lists: HousePost[][]): HousePost[] {
  const merged = lists.flat()
  merged.sort((a, b) => {
    const at = Date.parse(a.createdAt) || 0
    const bt = Date.parse(b.createdAt) || 0
    if (bt !== at) return bt - at
    return a.houseLabel.localeCompare(b.houseLabel) || a.id.localeCompare(b.id)
  })
  return merged
}
