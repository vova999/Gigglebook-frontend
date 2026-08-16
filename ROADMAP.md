# VietFam Roadmap

**Last updated:** 2026-08-04
**Status update (same day):** the whole **Now** section and the whole
**Next** (multi-tree) arc below are **implemented and verified** — photo
posting, real notifications/mentions, lunar giỗ, real offerings/attendees,
per-house sessions + "Your families" switcher, the merged remembrance
calendar, and the printable Lịch giỗ (`/lich-gio`). D1 and D2 are paid.
Items 9–13 and D3–D8 remain open.
**Where things stand:** the five core surfaces are live — Living Home, Search,
Map atlas, four-view Family Tree — with the social feed real for
posts/replies/hearts. The full stack deploys with one `docker compose up`
(see `DEPLOYMENT.md`). This file tracks what's *not* done: features to build
and debt to pay, ordered by what matters soonest.

Effort key: **S** = a day or two · **M** = up to a week · **L** = multi-week.

---

## Now — the features a family actually feels

### 1. Photo posting in the feed — **M**
The feed *renders* photos beautifully (photo-forward layout, tones,
captions) but the compose bar only takes text, and no upload path exists —
`createPost` POSTs JSON only. Posting photos is what a family does daily;
this is the biggest functional gap in the product.
- social: media upload endpoint + storage (start with a docker volume)
- frontend: file picker / drag-drop in `ComposeBar`, upload → attach to post

### 2. Real notifications + mentions — **M**
The app-bar unread badge and mentions are **mock data** — the real adapter
delegates them (`lib/api/social/client.ts:98-104`). These are what make the
feed social instead of a bulletin board, and the multi-tree switcher badges
(below) build on the same counts.
- social: notification rows on reply/heart/mention, `GET /v1/me/notifications`
- frontend: swap the mock delegation for real calls

### 3. Lunar giỗ (âm lịch) — **done, then widened to the whole app**
`lib/home/amlich.ts` (Hồ Ngọc Đức's algorithm) powers giỗ in
`lib/home/gio.ts`. It applies the HISTORICAL timezone convention — UTC+8
before 1968, UTC+7 after (decree 121/CP; the Tết Mậu Thân North/South
split) — verified against published Tết dates 1930–1969; a flat +7 mis-read
~4% of pre-1968 days, whole months at a time. The lunar calendar reaches
everywhere dates live: the shared fuzzy date field takes lunar entry
(Solar/Lunar toggle, leap months, converted to the Gregorian date Gramps
stores), and full dates echo their lunar reading with the can-chi year
("Lunar 20/3 Ất Mão") on person profiles, the tree panel and event pages.

A date ENTERED in lunar mode also keeps the family's exact statement on the
event as a `Lunar date` attribute (`lib/dates/lunar-attribute.ts`) —
provenance a conversion-convention change can never silently move. The
stated date outranks derivation on the giỗ altar and in display; the editor
seeds from it, removes it on a solar overwrite, and flags (without ever
deleting) a statement that stops matching a solar date edited elsewhere.
Still open: yearless lunar dates ("giỗ 20/3 âm lịch, year unknown") have no
solar equivalent and cannot be recorded yet.

Mixed families hold people remembered both ways, so each death record can
choose its anniversary calendar (`lib/dates/remembrance.ts`): a
"Remembered by Lunar/Solar" toggle on the death event, stored as a
`Remembrance calendar` attribute so every relative on every device sees the
same date — never a viewer setting. Solar-observed people keep a fixed
solar date each year, tagged honestly on the altar and Lịch giỗ; absence
means lunar, so untouched trees are byte-identical. Per-person only by
choice — no bulk "whole family to solar" action yet.

All calendar vocabulary lives in `lib/dates/lunar.ts` behind the
`lib/i18n/locale` seam, so it follows the app's language: English reads
"Solar"/"Lunar" and "Month 6 (leap)", Vietnamese reads "DL"/"ÂL" and
"Tháng 6 nhuận". Only the can-chi year names stay untranslated — they are
proper names. Filling in the `vi` column of `SUPPORTED_LOCALES` now flips
the whole calendar layer, giỗ tags included.

### 4. Giỗ offerings & attendees for real — **M**
The Altar card's interactive heart — who's bringing what, open slots,
"Bà nội, Bố, Anh Hùng & 6 more" — is mock-delegated. The UI is built; this
is backend work in vietfam-social plus swapping the delegation.

---

## Next — the multi-tree arc

Full design: `docs/MULTI_TREE_DESIGN.md`. Principle: *the tree is the
boundary for memories; the person is the boundary for remembrance.*

### 5. Parallel sessions + "Your families" switcher — **L**
Per-house session store (`{serverUrl, treeId, tokens}`), avatar-menu
switcher, add-a-family sign-in (credentials asked once per house, never
again), hard context switch. Zero backend changes.
**Prerequisite debt:** query-key namespacing and the token store rework
(D1, D2 below) — land these first or family A's cache leaks into family B.

### 6. Merged remembrance calendar — **M** (after 5)
Remembrance rail + altar card aggregate giỗ across all signed-in houses,
client-side, house-badged. Only name/date/house cross the boundary; tapping
an entry context-switches into that house. Loud degradation when a house is
unreachable — never a silently incomplete calendar.

### 7. Switcher badges + cross-house pointers — **S** (after 2 and 5)
Per-house unread counts in the switcher; giỗ entries as doorways.

### 8. Lịch giỗ — printable year view — **S–M** (after 6)
All giỗ, all houses, one page — the digital paper giỗ list. Possibly the
feature that makes the grandparents' generation take the app seriously.

---

## Later — rounding out the product

### 9. Chat (AI assistant) — **L**, or cut it — **S**
`app/(main)/chat/` is an empty directory behind a permission-gated nav item
that 404s. Decide: build a genealogy-aware assistant, or remove the nav item
until one exists. Shipping a dead nav item is the worst of both.

### 10. User settings page — **S**
`settings/user/page.tsx` is a "coming soon" stub. Minimum real version:
display name, password change, home person picker (exists in tree settings,
belongs here too).

### 11. Vietnamese i18n — **L**
next-intl is installed but unwired; the app is English-only — ironic for
VietFam. Pairs naturally with the kinship-label work (multi-tree gives each
house its own labels). Do after the multi-tree arc so strings are written
once.

### 12. Media detail page — **S**
Search hits for media route to the list (`search-client.tsx:134`) because no
detail page exists.

### 13. Family onboarding story — **S** (docs + small UX)
Register works, but first-user-becomes-owner / how relatives join the
bundled deployment is undocumented. A family member should be able to join
from a shared link with no ops knowledge.

---

## Technical debt register

| # | Debt | Why it bites | Effort | When |
|---|---|---|---|---|
| **D1** | React Query keys lack `treeId` (`['people']`, `['map', 'places']`) | cache leaks across trees the moment the switcher exists | S | before feature 5 |
| **D2** | Token store is single-slot (`lib/auth/tokens.ts`) | multi-tree needs per-house slots + active pointer; refresh must work for non-active houses | S–M | before feature 5 |
| **D3** | ~173 type errors; `ignoreBuildErrors: true` in `next.config.ts` | production builds aren't type-gated; errors live in legacy CRUD pages (`places`, `notes`, `sources`, `citations`, `repositories`, `events`, `families` new/edit) | M | decide the pages' fate first: **delete** (they duplicate Search + core surfaces; recommended) or fix their types — then re-enable type-gating |
| **D4** | No test suite (Vitest + Playwright configured, ~nothing written) | every refactor above is blind; gio.ts and the auth/session store are the highest-value targets | M (seed) | start with gio + tokens before features 3 & 5 touch them |
| **D5** | `NEXT_PUBLIC_API_URL` baked at build time | blocks the separate-stack-per-family topology; multi-server switching needs per-house runtime URLs | S (if D2's store carries `serverUrl` from day one) | design into feature 5 |
| **D6** | Search backend detection is a runtime heuristic (`param` vs `query` mode sniffing) | fine today; pin once the bundled backend is the only target | S | opportunistic |
| **D7** | Stale docs: `CODEBASE_OVERVIEW.md` (Nov 2025, pre-VietFam) | misleads anyone (or any agent) reading the repo | S | opportunistic |
| **D8** | Deploy hardening: HTTPS/domain, CI/CD, DB backups, secrets management | fine while local-only; required the day this serves the actual family | M–L | when leaving the local machine — **backups first** |

---

## Suggested order of attack

```
photo upload (1) ──► notifications (2) ──► offerings (4)
                                    │
lunar giỗ (3) ──────────────────────┤
                                    ▼
D1 + D2 ──► sessions & switcher (5) ──► merged calendar (6) ──► badges (7) ──► Lịch giỗ (8)
                                    │
settings (10) · chat decision (9) · media page (12) · onboarding (13)
                                    ▼
                        i18n (11) · D3 type-debt · D8 hardening
```

The first column is daily-use value (the feed becomes real). The middle arc
is the multi-tree design. The tail is polish and the debts that can wait —
except **D1/D2, which are prerequisites**, and **D4, which should grow a
little with every step**.
