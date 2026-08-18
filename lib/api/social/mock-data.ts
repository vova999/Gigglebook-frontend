/**
 * Design-parity sample content for the social layer, taken verbatim from the
 * VietFam handoff bundle (src-living/HomeApp.jsx). Used by the mock adapter
 * (until the vietfam-social backend is connected) and by scripts/seed.py in
 * vietfam-social to seed a demo database with the same content.
 *
 * Sample content reaches the screen ONLY through the mock adapter — that is,
 * only when no social backend is configured at all. It used to leak into the
 * live app as HOME_FALLBACK, filling the altar and the rails with an
 * invented ancestor whenever the real tree had nothing to say; those
 * surfaces now say nothing instead, which is the truth.
 */

import type {
  GioAttendees,
  GioIncense,
  GioOffering,
  MentionItem,
  NavCounts,
  Post,
  PresenceEntry,
  SocialProfile,
} from '@/types/social'

/* ---------- profiles ---------- */

export const MOCK_PROFILES = {
  baNoi: {
    id: 'p-ba-noi',
    displayName: 'Bà nội Mai',
    kinLabel: 'grandmother · Hà Nội',
    city: 'Hà Nội',
    personHandle: 'mock-ba-noi',
    alive: true,
  },
  anhHung: {
    id: 'p-anh-hung',
    displayName: 'Anh Hùng',
    kinLabel: 'uncle · Sài Gòn',
    city: 'Sài Gòn',
    personHandle: 'mock-anh-hung',
    alive: true,
  },
  coHoa: {
    id: 'p-co-hoa',
    displayName: 'Cô Hoa',
    kinLabel: 'aunt · Paris',
    city: 'Paris',
    personHandle: 'mock-co-hoa',
    alive: true,
  },
  boQuang: {
    id: 'p-bo-quang',
    displayName: 'Bố Quang',
    kinLabel: 'father · San Jose',
    city: 'San Jose',
    alive: true,
  },
  emLinh: {
    id: 'p-em-linh',
    displayName: 'Em Linh',
    kinLabel: "that's you",
    city: 'San Jose',
    genLabel: 'Gen V · San Jose',
    isMe: true,
    alive: true,
  },
} satisfies Record<string, SocialProfile>

/* ---------- feed ---------- */

export const MOCK_POSTS: Post[] = [
  {
    id: 'post-longan-tree',
    kind: 'story',
    author: MOCK_PROFILES.baNoi,
    topic: 'about Cụ cố Tâm',
    title: "The longan tree, and the year it almost didn't fruit.",
    body: 'Your great-grandfather planted it the year he came back from Huế. For forty seasons it gave fruit. The year your father was born, the rains were late, and we thought it was finished. But in tháng Bảy…',
    photo: { tone: 'garden' },
    hearts: 12,
    myHeart: false,
    reactions: [
      { kind: 'heart', count: 12, mine: false },
      { kind: 'flower', count: 2, mine: false },
    ],
    repliesSummary: "3 replies · 2 saved to Cụ cố Tâm's page",
    replies: [
      {
        id: 'reply-1',
        author: MOCK_PROFILES.anhHung,
        body: "Mẹ, I remember climbing that tree. I'll send the photo from 1992.",
        reactions: [{ kind: 'heart', count: 2, mine: false }],
        whenLabel: 'yesterday',
        createdAt: '2026-06-09T09:00:00Z',
      },
      {
        id: 'reply-2',
        author: MOCK_PROFILES.emLinh,
        body: "Saving this for Bảo when he's older.",
        reactions: [],
        whenLabel: '22h',
        createdAt: '2026-06-09T11:00:00Z',
      },
      {
        id: 'reply-3',
        author: MOCK_PROFILES.coHoa,
        body: 'The year Bố was born was tháng Bảy 1968. The tree fruited late that year — Mẹ wrote about it in her journal.',
        reactions: [{ kind: 'incense', count: 1, mine: false }],
        whenLabel: '6h',
        createdAt: '2026-06-10T03:00:00Z',
      },
    ],
    whenLabel: '2 days ago',
    createdAt: '2026-06-08T08:00:00Z',
  },
  {
    id: 'post-bao-school',
    kind: 'photo',
    author: MOCK_PROFILES.anhHung,
    topic: 'Bảo, first day of school',
    photo: {
      tone: 'living',
      caption:
        '"Cháu đeo khăn quàng đỏ giống bố ngày xưa." — He looks like his grandfather did at six.',
    },
    hearts: 7,
    myHeart: false,
    reactions: [
      { kind: 'heart', count: 7, mine: false },
      { kind: 'laugh', count: 1, mine: false },
    ],
    replies: [
      {
        id: 'reply-4',
        author: MOCK_PROFILES.baNoi,
        body: 'Giống hệt. Cho bà gửi ảnh này sang nhé.',
        reactions: [],
        whenLabel: '20h',
        createdAt: '2026-06-09T13:00:00Z',
      },
      {
        id: 'reply-5',
        author: MOCK_PROFILES.emLinh,
        body: 'Bảo ơi, cô nhớ em quá!',
        reactions: [],
        whenLabel: '18h',
        createdAt: '2026-06-09T15:00:00Z',
      },
    ],
    pinnedToLabel: "Pinned to Bảo's page",
    whenLabel: 'yesterday',
    createdAt: '2026-06-09T08:00:00Z',
  },
  {
    id: 'post-canh-chua',
    kind: 'recipe',
    author: MOCK_PROFILES.emLinh,
    topic: 'from Bà ngoại',
    title: "Bà ngoại's canh chua — written down at last.",
    quote:
      '"Cá lóc, me chua, một ít rau ngổ, dứa cho ngọt — đừng cho quá nhiều ớt như Bố con…"',
    hearts: 4,
    myHeart: true,
    reactions: [{ kind: 'heart', count: 4, mine: true }],
    replies: [],
    recipeMeta: {
      stepsTotal: 6,
      stepsTranscribed: 1,
      savedToLabel: 'Saved to the kitchen book',
    },
    whenLabel: 'last Sunday',
    createdAt: '2026-06-07T10:00:00Z',
  },
]

/* ---------- rail ---------- */

export const MOCK_PRESENCE: PresenceEntry[] = [
  { profile: MOCK_PROFILES.anhHung, stateLabel: 'reading', placeTimeLabel: 'Sài Gòn · 09:42' },
  { profile: MOCK_PROFILES.coHoa, stateLabel: 'wrote a reply', placeTimeLabel: 'Paris · 04:42' },
  {
    profile: MOCK_PROFILES.boQuang,
    stateLabel: 'looking at photos',
    placeTimeLabel: 'San Jose · 02:42',
  },
  {
    profile: MOCK_PROFILES.baNoi,
    stateLabel: 'asleep · last seen 6h',
    placeTimeLabel: 'Hà Nội · 09:42',
  },
]

export const MOCK_MENTIONS: MentionItem[] = [
  {
    id: 'mention-1',
    who: 'Bà nội',
    body: 'asked you for the bánh chưng photo from last Tết.',
    whenLabel: '2d',
  },
  {
    id: 'mention-2',
    who: 'Cô Hoa',
    body: 'mentioned you on Cụ cố Tâm’s page.',
    whenLabel: '6h',
  },
]

/* ---------- altar (giỗ) ---------- */

export const MOCK_OFFERINGS: GioOffering[] = [
  {
    id: 'off-1',
    whoLabel: 'Bà nội',
    item: 'Mâm cơm cúng — gà, xôi, canh',
    note: 'as always',
    state: 'set',
  },
  {
    id: 'off-2',
    whoLabel: 'Anh Hùng',
    item: 'Hoa cúc trắng & nhang',
    note: 'from the Sài Gòn florist',
    state: 'set',
  },
  { id: 'off-3', whoLabel: 'you', item: '— open —', note: 'no one has offered', state: 'open' },
]

export const MOCK_INCENSE: GioIncense = {
  profiles: [MOCK_PROFILES.baNoi, MOCK_PROFILES.coHoa],
  moreCount: 0,
  label: 'Bà nội, Cô Hoa',
  mine: false,
}

export const MOCK_ATTENDEES: GioAttendees = {
  profiles: [
    MOCK_PROFILES.baNoi,
    MOCK_PROFILES.boQuang,
    MOCK_PROFILES.anhHung,
    MOCK_PROFILES.coHoa,
    MOCK_PROFILES.emLinh,
  ],
  moreCount: 6,
  label: 'Bà nội, Bố, Anh Hùng & 6 more',
}

export const MOCK_NAV_COUNTS: NavCounts = {
  today: 4,
  feed: 12,
  mentions: 2,
  ancestorPages: 7,
  photos: 384,
  stories: 41,
  recipes: 9,
}
