/**
 * Social layer contract — shared by the mock adapter (design-parity data)
 * and the real adapter backed by the separate vietfam-social service.
 *
 * The UI talks only to the `SocialApi` interface via `getSocialApi()`
 * (lib/api/social). Keep these shapes in sync with vietfam-social's
 * pydantic schemas (app/schemas.py).
 */

// `memory` is the one user-facing type. story/photo/recipe linger only so
// older posts still render; the card decides its layout from content, not kind.
export type PostKind = 'memory' | 'story' | 'photo' | 'recipe'

export type FeedFilter = 'all' | PostKind | 'replies'

/** Gradient presets for placeholder photos (design's PhotoBlock tones). */
export type PhotoTone = 'warm' | 'kitchen' | 'garden' | 'sepia' | 'market' | 'living'

/** The curated reaction palette. Order here is render order everywhere. */
export const REACTION_KINDS = ['heart', 'incense', 'pray', 'laugh', 'cry', 'flower'] as const
export type ReactionKind = (typeof REACTION_KINDS)[number]

export const REACTION_EMOJI: Record<ReactionKind, string> = {
  heart: '❤️',
  incense: '🕯️',
  pray: '🙏',
  laugh: '😂',
  cry: '😢',
  flower: '🌸',
}

/** One emoji's tally on a post or reply; only kinds with a count appear. */
export interface ReactionSummary {
  kind: ReactionKind
  count: number
  mine: boolean
}

export interface SocialProfile {
  id: string
  displayName: string
  /** Kinship label shown in italic serif, e.g. "grandmother · Hà Nội" or "that's you". */
  kinLabel: string
  city?: string
  /** Mono uppercase identity subtitle, e.g. "Gen V · San Jose". */
  genLabel?: string
  /** Gramps person handle this member is linked to, if claimed. */
  personHandle?: string
  avatarUrl?: string
  isMe?: boolean
  alive?: boolean
}

export interface Reply {
  id: string
  author: SocialProfile
  body: string
  reactions: ReactionSummary[]
  /** Human label like "yesterday", "22h". */
  whenLabel: string
  createdAt: string
}

export interface PostPhoto {
  tone: PhotoTone
  src?: string
  caption?: string
}

export interface RecipeMeta {
  stepsTotal: number
  stepsTranscribed: number
  savedToLabel: string
}

/** The audience line on a post: the chi it was written for. */
export interface BranchRef {
  id: string
  name: string
}

export interface Post {
  id: string
  kind: PostKind
  author: SocialProfile
  /** Mono label next to the kind, e.g. "about Cụ cố Tâm", "Bảo, first day of school". */
  topic?: string
  title?: string
  body?: string
  /** Quoted block (recipes). */
  quote?: string
  photo?: PostPhoto
  /** @deprecated Superseded by `reactions`; still sent by the backend. */
  hearts: number
  /** @deprecated Superseded by `reactions`; still sent by the backend. */
  myHeart: boolean
  reactions: ReactionSummary[]
  replies: Reply[]
  /** Mono bronze line above replies, e.g. "3 replies · 2 saved to Cụ cố Tâm's page". */
  repliesSummary?: string
  /** Mono note bottom-right, e.g. "Pinned to Bảo's page". */
  pinnedToLabel?: string
  recipeMeta?: RecipeMeta
  /** Gramps person handles this post is about. */
  personHandles?: string[]
  /** Who may read it: a chi of the house, or null/absent for everyone in it. */
  branch?: BranchRef | null
  whenLabel: string
  createdAt: string
}

export interface PostCreateInput {
  kind: PostKind
  title?: string
  body?: string
  topic?: string
  quote?: string
  photoTone?: PhotoTone
  photoCaption?: string
  /** URL returned by uploadPhoto — attaches the uploaded image. */
  photoSrc?: string
  personHandles?: string[]
  /** Write it for one chi only; omit for the whole house. */
  branchId?: string | null
}

export interface UploadedPhoto {
  id: string
  url: string
}

export interface PresenceEntry {
  profile: SocialProfile
  /** Italic serif state, e.g. "reading", "wrote a reply", "asleep · last seen 6h". */
  stateLabel: string
  /** Mono right column, e.g. "Sài Gòn · 09:42". */
  placeTimeLabel: string
}

export interface MentionItem {
  id: string
  who: string
  body: string
  whenLabel: string
}

export interface GioOffering {
  id: string
  /** Mono label, e.g. "· Bà nội" — or "· you · open" when state is open. */
  whoLabel: string
  item: string
  note: string
  state: 'set' | 'open'
}

/** Who lit incense for an ancestor this year — the remembrance row. */
export interface GioIncense {
  profiles: SocialProfile[]
  moreCount: number
  label: string
  /** Whether the caller has lit one — the button's pressed state. */
  mine: boolean
}

export interface GioAttendees {
  profiles: SocialProfile[]
  moreCount: number
  /** e.g. "Bà nội, Bố, Anh Hùng & 6 more" */
  label: string
}

export interface NavCounts {
  today: number
  feed: number
  mentions: number
  ancestorPages: number
  photos: number
  stories: number
  recipes: number
}

export interface NotificationsSummary {
  unread: number
}

/**
 * The full social surface the home screen consumes. The real adapter
 * implements the feed slice (MVP) and delegates the rest to the mock
 * until later phases land.
 */
export interface SocialApi {
  /** `person` returns only memories anchored to that person (their wall). */
  getFeed(params?: { filter?: FeedFilter; person?: string }): Promise<Post[]>
  createPost(input: PostCreateInput): Promise<Post>
  /** Upload a photo; the returned url goes into PostCreateInput.photoSrc. */
  uploadPhoto(file: File): Promise<UploadedPhoto>
  addReply(postId: string, body: string): Promise<Reply>
  toggleReaction(
    subject: 'post' | 'reply',
    id: string,
    kind: ReactionKind,
    on: boolean
  ): Promise<{ reactions: ReactionSummary[] }>
  getMyProfile(): Promise<SocialProfile>
  getPresence(): Promise<PresenceEntry[]>
  getMentions(): Promise<MentionItem[]>
  getGioOfferings(personHandle: string, year: number): Promise<GioOffering[]>
  getGioAttendees(personHandle: string, year: number): Promise<GioAttendees>
  getGioIncense(personHandle: string, year: number): Promise<GioIncense>
  setGioIncense(personHandle: string, year: number, lit: boolean): Promise<GioIncense>
  getNavCounts(): Promise<NavCounts>
  getNotificationsSummary(): Promise<NotificationsSummary>
}

// ── chi: branch audiences inside a house ────────────────────────────────────

export type BranchOverrideMode = 'add' | 'remove'

/** A chi as the whole house sees it — by name, with whether YOU are in it or run it. */
export interface Branch {
  id: string
  name: string
  /** The ancestor it is anchored to — a person handle in this house's tree. */
  anchorPersonHandle: string
  coverUrl: string | null
  /** Gramps username of the founder, the chi's own keeper. */
  createdBy: string
  /** Seats: people the tree places under the anchor (spouses included). */
  peopleCount: number
  postCount: number
  isMember: boolean
  isAdmin: boolean
  peopleSyncedAt: string
  createdAt: string
}

export interface BranchOverride {
  username: string
  mode: BranchOverrideMode
  createdAt: string
}

/** The inside of a chi: its seats and the keeper's corrections. */
export interface BranchDetail extends Branch {
  people: string[]
  overrides: BranchOverride[]
}
