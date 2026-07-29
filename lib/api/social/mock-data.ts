/**
 * Design-parity sample content for the social layer, taken verbatim from the
 * VietFam handoff bundle (src-living/HomeApp.jsx). Used by the mock adapter
 * (until the vietfam-social backend is connected) and by scripts/seed.py in
 * vietfam-social to seed a demo database with the same content.
 *
 * Also exports HOME_FALLBACK: sample content for Gramps-derived sections
 * (altar, giỗ ahead, living strip, quiet to-do, on this day) shown when the
 * connected tree has no usable data yet.
 */

import type {
  GioAttendees,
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
    alive: true,
  },
  anhHung: {
    id: 'p-anh-hung',
    displayName: 'Anh Hùng',
    kinLabel: 'uncle · Sài Gòn',
    city: 'Sài Gòn',
    alive: true,
  },
  coHoa: {
    id: 'p-co-hoa',
    displayName: 'Cô Hoa',
    kinLabel: 'aunt · Paris',
    city: 'Paris',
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
    repliesSummary: "3 replies · 2 saved to Cụ cố Tâm's page",
    replies: [
      {
        id: 'reply-1',
        author: MOCK_PROFILES.anhHung,
        body: "Mẹ, I remember climbing that tree. I'll send the photo from 1992.",
        whenLabel: 'yesterday',
        createdAt: '2026-06-09T09:00:00Z',
      },
      {
        id: 'reply-2',
        author: MOCK_PROFILES.emLinh,
        body: "Saving this for Bảo when he's older.",
        whenLabel: '22h',
        createdAt: '2026-06-09T11:00:00Z',
      },
      {
        id: 'reply-3',
        author: MOCK_PROFILES.coHoa,
        body: 'The year Bố was born was tháng Bảy 1968. The tree fruited late that year — Mẹ wrote about it in her journal.',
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
    replies: [
      {
        id: 'reply-4',
        author: MOCK_PROFILES.baNoi,
        body: 'Giống hệt. Cho bà gửi ảnh này sang nhé.',
        whenLabel: '20h',
        createdAt: '2026-06-09T13:00:00Z',
      },
      {
        id: 'reply-5',
        author: MOCK_PROFILES.emLinh,
        body: 'Bảo ơi, cô nhớ em quá!',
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

/* ---------- fallback samples for Gramps-derived sections ----------
   Shown when the connected tree has no usable data (empty tree, no
   death dates, no dated media). Matches the design artboard. */

export const HOME_FALLBACK = {
  altar: {
    name: 'Cụ cố Tâm',
    fullName: 'Cụ cố Nguyễn Văn Tâm',
    kin: 'great-grandfather',
    years: '1923–1998',
    nth: 28,
    daysUntil: 9,
    dateLabel: '22 May',
    headlineEm: 'rằm tháng Năm',
    narrative:
      'The longan tree he planted is fruiting. Bà nội wrote about it on Sunday. If you have a memory of him, this is a good week to put it down.',
    personHandle: undefined as string | undefined,
  },
  gioAhead: [
    { day: '15', month: 'T.5', who: 'Cụ cố Tâm', detail: '28th · in 9d' },
    { day: '03', month: 'T.7', who: 'Cụ Trần T. Hoa', detail: '50th · in 38d' },
    { day: '22', month: 'T.8', who: 'Bác Lê V. Hùng', detail: '12th · in 80d' },
  ],
  livingStrip: [
    { name: 'Cụ cố Tâm', kin: 'g-grandfather', years: '1923–98', alive: false, sepia: 0.5 },
    { name: 'Cụ Hoa', kin: 'g-grandmother', years: '1928–02', alive: false, sepia: 0.42 },
    { name: 'Bà nội Mai', kin: 'grandmother', years: '1945—', alive: true, sepia: 0.06 },
    { name: 'Bố Quang', kin: 'father', years: '1968—', alive: true, sepia: 0.06 },
    { name: 'Mẹ Hương', kin: 'mother', years: '1972—', alive: true, sepia: 0.06 },
    { name: 'Anh Hùng', kin: 'uncle', years: '1965—', alive: true, sepia: 0.06 },
    { name: 'Bảo', kin: 'cousin · 6', years: '2019—', alive: true, sepia: 0.06 },
  ],
  quietTodos: [
    {
      question: 'Where was Cụ Hoa born?',
      subNote: 'Bà nội might know — Hà Tĩnh village?',
      hint: 'open · ask Bà nội',
    },
    {
      question: "Cụ cố Tâm's wedding year — 1949 or 1950?",
      subNote: 'Two sources conflict.',
      hint: 'conflict · 2 sources',
    },
    {
      question: 'A photo of the longan tree before 1995?',
      subNote: 'Anh Hùng said he had one.',
      hint: 'photo wanted',
    },
  ],
  onThisDay: {
    caption: "Linh's graduation, hôm nay năm 2018.",
    metaLabel: "· 8 years ago · Bà nội's roll",
    tone: 'market' as const,
  },
}
