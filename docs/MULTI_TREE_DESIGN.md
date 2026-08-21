# Multi-Tree Design — One Person, Many Houses

**Status:** proposed · not yet implemented
**Depends on:** parallel auth sessions (this doc), no backend changes required for v1

---

## 1. Why this feature exists

A married person belongs to more than one family space. The realistic ceiling
is **four trees for one person**: your paternal side (nhà nội), your maternal
side (nhà ngoại), and the same two on your spouse's side. You attend giỗ on
all of them. Today the app has no way to express this — one account sees
exactly the one tree named in its JWT, and there is no switcher.

The design principle that resolves every question below:

> **The tree is the boundary for memories. The person is the boundary for
> remembrance.**
>
> Feeds, walls, photos, offerings — *content* — are family-shaped, and hard
> per-tree boundaries are correct. The giỗ calendar is *time*-shaped and
> belongs to the person: you have one year, across four houses. A calendar
> that shows one house at a time is broken by definition.

## 2. Current state (what already exists)

| Layer | State |
|---|---|
| JWT | every token carries a `tree` claim — the tenant boundary |
| Frontend plumbing | `getTreeId()` (`lib/auth/tokens.ts:75`), `treeId` in auth context, per-tree localStorage settings (`settings_tree[treeId]`) |
| Social backend | **fully multi-tree**: every row scoped by `tree_id`, unique `(tree_id, username)` profiles — tenants purely off the JWT claim |
| Gramps backend | our deployment pins **single-tree mode** (`GRAMPSWEB_TREE` in compose); upstream supports multi-tree mode, but a user account belongs to exactly one tree |
| UI | **nothing** — no switcher, no tree picker at login, nothing calls `/api/trees/` |

## 3. Auth: does switching need re-auth?

Technically a new token is unavoidable — the `tree` claim scopes every API
call on both backends. The design question is whether the user *feels* it.

| Option | Backend work | UX | Verdict |
|---|---|---|---|
| Password on every switch | none | user retypes password to flip houses | **rejected** — feature would go unused |
| Token exchange endpoint (one identity → token for any member tree) | fork Gramps Web's user model (users belong to one tree upstream) | seamless | **future upgrade path**, not v1 — forking upstream auth is real maintenance debt |
| **Parallel sessions in the client** (Google-account-switcher pattern) | **none** | sign in to each family once at add-time; one-click silent switch forever after | **chosen** |

**v1 = parallel sessions.** The frontend keeps one token pair *per tree* with
an active-tree pointer. Switching swaps the active pair and refreshes it
silently. If a real shared-identity system ever lands, the switcher UI stays
identical — only the plumbing under it changes.

## 4. The switcher UX

Frame it as **"Your families"**, not workspace administration. Family is a
property of the page, not a hidden global mode, so there is exactly **one**
switcher and it lives in the header of every page that renders one family —
"People of · Nhà Nội ▾" — never in the app bar or the avatar menu:

- ordinary scoped pages (people, photos, search, records) get it from the
  main layout, as a line above the content;
- the full-bleed canvases draw the same control inside their own chrome:
  the tree's title row ("The family tree of · Nhà Nội ▾"), the map's
  places panel.

The app bar is the app's — navigation, the bell, the account (Profile,
Settings, Sign out). From a merged page (Home, the feed) a switch would
change nothing on screen, which is the inert global mode this design avoids;
those pages carry no selector at all. *Visiting* a family's page — Home's
"Your families" card, the hamburger menu, the newspaper icon beside each
switcher row — never switches. With a single family the switcher is absent:
there is no scope to choose.

The selector opens this list:

```
  Trần family      · Nhà nội        ← active
  Nguyễn family    · Nhà ngoại       (2)
  Phạm family      · Bên vợ          (3)
  Lê family        · Bên vợ
  ─────────────────────────────
  + Add a family…                    (sign in once)
```

- Switching is a **hard context switch** (like Slack): the whole app —
  feed, tree, map, search — flips to the selected house. Never a merged view;
  merged content confuses provenance ("whose grandmother is this?").
- The badge next to each inactive house is its **unread count** — metadata,
  not content. Badges are what make people actually switch.
- "Add a family" is the only moment that ever asks for credentials.

## 5. The merged remembrance calendar

The one thing that *does* cross tree boundaries — because it is
person-level, not family-level.

### Mechanism: client-side aggregation

The device holds a valid session for each house, so the client — not any
server — does the merge:

```
for each family session (up to 4 tokens):
    fetch death events → derive giỗ candidates   (lib/home/gio.ts, exists)
merge → one chronological list, each entry tagged with its house
```

### What crosses the boundary, and what never does

| Crosses (metadata) | Never crosses (content) |
|---|---|
| person's name | the memory wall |
| giỗ date + countdown | photos |
| house label ("· Nhà nội") | the offerings thread |
| kinship label *as that house names them* | presence, replies, hearts |

Tapping an entry from another house **performs the context switch** and
lands on that person's altar — inside their family's space, where the
content lives.

### Surfaces that change

- **Remembrance rail (Home):** stops being "this tree's giỗ" and becomes
  *every giỗ across your houses* — one merged timeline, soonest first,
  house-badged:

  ```
  · Remembrance
    Giỗ ông nội        · Nhà nội    in 4 days
    Giỗ bà ngoại vợ    · Bên vợ     in 11 days
    Giỗ cụ Tổ          · Nhà ngoại  T.9
  ```

- **Altar card:** shows the soonest giỗ **across all houses**. If it belongs
  to another tree, the card renders the summary and switching is one tap.
  The most important date in your life shouldn't hide because you're
  standing in the wrong room.

- **Lịch giỗ (later):** a year view of all giỗ across all houses, one page,
  **printable** — the digital version of the paper giỗ list real families
  keep. Falls straight out of the merge.

### Why client-side (and not the social service)

Two reasons, both fatal to the server-side alternative:

1. **Giỗ dates come from Gramps** (death events), not social — social would
   have to mirror them.
2. Server-side aggregation only works if all families share one social
   deployment. The realistic long-term topology is **each family hosting
   their own stack**; an aggregator dies the day the in-laws run their own
   box. Client-side aggregation with per-tree tokens works in **both**
   topologies and needs **zero** backend changes.

Cost is near-zero: death dates are essentially immutable, so the merged
calendar caches aggressively (React Query per-tree keys + localStorage);
non-active houses sync on app load and rarely after.

### The failure rule (hold this hard)

> **If a house can't be reached, say so — never show an incomplete calendar
> silently.**

An expired session or unreachable server must degrade to the cached entries
plus a quiet `Nhà ngoại · last synced Tuesday · sign in again` line. A giỗ
silently missing from the list *is* the disaster this feature exists to
prevent; stale-but-visible is fine, invisible is not.

## 6. How social reflects multi-tree

- **Zero backend change for v1.** Social tenants off the JWT claim — swap
  the token and feed/walls/hearts switch tenancy automatically.
- **Separate profile per house is a feature, not a bug.** The schema already
  enforces `(tree_id, username)` uniqueness, and it's culturally correct:
  in your father's family you're "Anh Hùng", in your in-laws' you're
  "Con rể". Role, kinship label, even tone of posts legitimately differ per
  house. Do not unify profiles.
- **Never merge feed content.** The tree is the privacy boundary. A memory
  about your grandmother belongs to *her* family's space.
- **Aggregate only metadata:** per-house unread badges in the switcher,
  fetched with each house's own token.
- **Name and face are stored per house, edited once.** `display_name` and
  `avatar_url` live on each family's profile row (so posts keep the name and
  face that family knew), but everyday editing happens at the account level:
  `PATCH /v1/me/account` fans both out across every membership, and a family
  joined later inherits them at provisioning. `PUT /v1/me/profile` remains
  the per-family primitive — the extension point for "a different photo in
  this family" — so nothing is unified, only defaulted.
- **Merged chrome asks the account who you are.** `useMyName()` resolves
  account → active profile → Gramps, because the greeting appears on Home
  and the feed, which span every family; answering with one family's name
  there would be a category error. Per-family names still render everywhere
  they belong, straight from `post.author.displayName`.

## 7. Implementation traps (known land mines)

1. **React Query keys lack `treeId`.** Keys like `['people']` and
   `['map', 'places']` would serve family A's cache to family B after a
   switch. Namespace every key with the active tree id (or nuke the cache on
   switch — namespacing is better, it keeps the return-switch instant).
2. **The token store is single-slot.** `lib/auth/tokens.ts` assumes one
   access/refresh pair in localStorage. It must become per-tree slots plus
   an active-tree pointer, and `ensureFreshAccessToken()` must be able to
   refresh a *non-active* house's token for the calendar/badge fetches.
3. **`NEXT_PUBLIC_API_URL` is baked at build time.** Fine while all houses
   live on one server (multi-tree mode on the bundled stack). The
   separate-stacks-per-family topology needs the API base URL to become a
   *per-house* runtime value stored alongside its tokens. Design the session
   store as `{serverUrl, treeId, tokens}` from day one so this is a data
   change, not a refactor.
4. **Deployment switch.** The bundled compose pins `GRAMPSWEB_TREE`
   (single-tree mode). Hosting multiple trees on the one instance means
   removing that pin (multi-tree mode) and bootstrapping additional trees —
   a deploy-doc change, not a code change.

## 8. Phasing

| Phase | Scope | Backend work |
|---|---|---|
| **1 — Sessions & switcher** | per-house session store (`{serverUrl, treeId, tokens}`), "Your families" avatar menu, add-a-family sign-in, hard context switch, query-key namespacing | none |
| **2 — Merged remembrance** | rail + altar card aggregate across houses, house badges, loud-degradation states | none |
| **3 — Badges & pointers** | per-house unread counts in the switcher, cross-house giỗ tap-through | social notification counts (already on the roadmap) |
| **4 — Lịch giỗ** | printable year view across all houses | none |
