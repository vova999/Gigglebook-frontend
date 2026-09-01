# Chi Design — One Home, Many Audiences

**Status:** implemented (backend + frontend v1) · this doc is the reference
**Depends on:** multi-tree sessions (MULTI_TREE_DESIGN.md), membership and
identity claims (MEMBERSHIP_DESIGN.md)

---

## 1. Why this feature exists

A house is a tree, and the tree is the whole họ: at clan scale that is
hundreds of people, most of whom a member has never met. A feed read by
three hundred semi-strangers is a broadcast channel — nobody writes their
kids' first day of school into it, the feed goes quiet, and the app becomes
something you read, not somewhere you live. The lived social unit of a
Vietnamese family is not the họ but the **chi**: everyone under one
ancestor, the branch that actually gathers at Tết and cooks for the giỗ.

The workaround members reach for without this feature is worse than the
feature: founding a *second house* for their branch. That creates a new,
unlinked, irreversible Gramps tree, duplicates people across trees, and
splinters the genealogy for good. A chi keeps the branch inside the one
true tree.

The principle, extended from MULTI_TREE_DESIGN.md:

> **The tree is the boundary for memories. The person is the boundary for
> remembrance. The chi is the boundary for everyday writing.**
>
> A house still holds one genealogy, one people list, one map, one
> calendar. What a chi scopes is *posts* — who may read what is written —
> and nothing else.

## 2. What a chi is

A **chi** is a named audience inside a house, anchored to one person on the
tree. Its **seats** are the anchor, the anchor's spouses, every descendant,
and every descendant's spouse — `IsDescendantFamilyOf` in Gramps' own
filter vocabulary, inclusive. The married-in aunt who runs every giỗ is in;
that is the point of seating spouses.

- One chi per anchor per house (`UNIQUE (tree_id, anchor_person_handle)`).
- The founder is the chi's keeper. House keepers (`EditOtherUser`) run every
  chi — rename, cover, re-seat, overrides, delete-when-empty — but **read
  none by right**. *Trưởng họ is the plumber, not the reader.*
- Nesting is free and unmodelled: "Chi ông Cố" contains "Chi ông Ba"
  because one seat set contains the other. There is no hierarchy table and
  no hierarchy UI.
- A chi is a *room you can visit* (`/family/{houseId}/chi/{chiId}`), never
  a mode you switch into. Home stays one merged stream; the chi is a line
  on the card and a choice in the composer.

## 3. Who is in it — resolved, never stored

The service never stores "these usernames are in this chi". It stores:

| Table | Holds |
|---|---|
| `branches` | the room: tree, anchor handle, name, cover, founder, `people_synced_at` |
| `branch_people` | the seats — person handles, computed by the client from the tree |
| `branch_members` | the keeper's word — `(username, add \| remove)` |
| `posts.branch_id` | a post's audience; `NULL` = everyone in the house |

Membership is derived at read time (`app/branches.py:visible_branch_ids`):

```
in(chi, profile) =
    'add' override for profile.username
 OR ( profile.person_handle ∈ seats(chi)  AND  no 'remove' override )
```

Consequences, all intended:

- **Claiming your seat walks you in; releasing it walks you out.** There
  are no chi invites. The claim is the door, which gives "who are you on
  the tree?" a reason members feel.
- **No username list can go stale.** A birth, a marriage, a corrected
  parent: re-read the tree ("Follow the tree" in the keeper's drawer) and
  the seats change; the keeper's add/remove words survive re-seating.
- **The tree cannot be weaponised.** A feuding uncle cannot found a chi
  that excludes his brother's line by fiat — the tree seats them. He can
  `remove` a person by hand, visibly, as a keeper's act.

The backend never reads genealogy (it only ever provisions users and
trees), so the **client computes the seats** with a Gramps filter rule and
submits them: `lib/tree/descendant-family.ts`. Trusting the founder's list
is safe — it can only contain people, being seated grants *reading*, never
authority, and a house keeper can re-seat from the tree at any time.

## 4. The visibility line

Two places hold it, and only two:

- `routers/feed.py` — the feed query carries
  `branch_id IS NULL OR branch_id IN visible(profile)`; `?branch=` asks for
  one chi and needs a seat (403, house keepers included). The person wall
  (`?person=`) goes through the same clause.
- `routers/posts.py:_load_post` — the permalink, replies and reactions all
  load the post through here; a chi post someone cannot read is a **404**,
  not a 403, so the existence of a memory is not leaked either.

Around them: `notify_post_created` drops @mentions that could not open the
post; `MemberOut` carries `username` and `personHandle` so the members
card can explain why someone is in or out.

## 5. Surfaces

- **Composer** — the family `<select>` became an audience `<select>`:
  *"Nhà Nội — everyone"*, *"Nhà Nội › Chi ông Ba · 27 people"*. The
  default is one rule (`lib/home/compose-audience.ts`): a chi's page → that
  chi; a family's page → the whole family; Home → where you last wrote,
  and the first time ever the *smallest* chi you belong to. Reaching too
  few people is the smaller mistake. Tagging never widens the audience — a
  tagged person outside the chi is named out loud.
- **Cards** — `· Nhà Nội › Chi ông Ba`, a doorway to the chi's room.
- **Chi page** — header, composer already pointed at the chi, its memories;
  rail: who is in it and why (with the keeper's `Let in` / `Keep out` /
  `Undo`), the keeper's drawer, the giỗ of the people it seats. An outsider
  sees the name and the way in, never the memories.
- **Family page** — "Branches of this house": every chi by name (a family
  knows its own branches), yours as doorways, and "Found a chi", which
  offers your own parents, grandparents and great-grandparents as anchors
  before a search.
- **Home rail** — your chi nested under each family, as places to visit.

## 6. What crosses the boundary, and what never does

Crosses: the chi's name and seat count (every house member sees the list),
the anchor's name. Never: a chi's posts, replies, reactions, or the
existence of a particular memory (404). Giỗ stays person-shaped and merged
— a chi's page narrows the calendar to its seats, it does not own them.

## 7. Traps

1. `PATCH` a chi with `model_fields_set`: an omitted `coverUrl` is left
   alone; an explicit `null` takes it down. Otherwise every rename wipes the
   cover.
2. The chi feed's React Query key sits under `['merged-feed', houseId]` on
   purpose — new posts and reactions invalidate that prefix already.
3. `useMyClaim()` is active-house only. On a visited family, read your
   seat off `/v1/members` (`isMe` + `personHandle`), which is per-house.
4. Reading the tree (founding, re-seating) goes through the active
   session's API client; those two levers `setActiveHouse` first, silently,
   the way inviting does. Everything else about a chi is per-house.
5. Deleting a chi with memories in it is refused (409): allowing it would
   either lose them or widen them to the whole house. Take the memories
   down first.
6. Mock mode (`NEXT_PUBLIC_SOCIAL_API_URL` empty): no chi exist; the
   composer collapses to the old family picker.

## 8. Not in v1, by decision

Chi invites (the claim is the door), chat, a hierarchy view, chi-scoped
giỗ, a separate home per chi, per-chi notification settings, editing a
post's audience after the fact. Wanting any of these is the signal that
"audiences" is drifting back toward "multiple homepages".
