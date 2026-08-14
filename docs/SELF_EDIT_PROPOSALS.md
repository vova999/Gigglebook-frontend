# Self-Edit Proposals — "that's my record, and it's wrong"

**Status:** proposed · not yet implemented
**Depends on:** identity claims (`person_handle`, shipped), `gramps_admin`
(shipped), `PlacementRequest` as the pattern to copy (shipped)

---

## 1. The gap this closes

Claiming a person record today grants **identity, not agency**. The claim
writes exactly one field on the social profile (`profiles.py:67-85`), and
nothing in either backend reads it for authorization. Edit rights come from
somewhere else entirely: the `permissions` array inside the Gramps JWT,
derived from the tree role (`lib/auth/tokens.ts:92-105`). Invites default to
role 1 (`schemas.py:239`) — read-only.

So the member journey ends in a wall:

> You find yourself in the tree. You claim it. Your birth year is wrong, and
> your name is the one nobody has called you since school. The app's answer
> is "message the keeper."

That is the single most common thing a member will ever want to change, and
it is also the moment they are most motivated to engage. Answering it with
silence wastes the claim we just spent the whole onboarding flow earning.

## 2. Why not simply grant edit rights

**Gramps has no per-object ACL.** Roles are tree-wide: role 3 (editor)
carries `EditObject` for *every* record in the tree. There is no way to
express "may edit exactly one person" in the permission model we get from
upstream. Bumping a member to editor so they can fix their own birth year
also lets them re-parent your grandmother.

And the tree is not a personal profile. Your birth date is a fact in your
parents' record too; your surname is the record the grandchildren will read.
Shared truth deserves a curator — that is exactly what a keeper is.

**Frontend gating would not be security.** Hiding a button changes nothing:
a role-1 token is refused at the Gramps API regardless of what the UI shows.
Any real self-edit has to be enforced server-side.

## 3. The design principle

> **The keeper curates the record. The member is the authority on their own
> facts. So members propose, keepers approve — and the claim is what makes
> the proposal legitimate.**

This is the same shape as `PlacementRequest` ("I'm not in the tree yet"),
which already handles the sibling case. Self-edit proposals are the same
conversation one step later: *"I'm in the tree, and I'm wrong."*

## 4. Two lanes, kept apart

| Lane | Fields | Write path | Approval |
|---|---|---|---|
| **A — who I am here** (shipped) | `display_name`, `avatar_url`, `kin_label`, `city` | social profile row | instant, no review |
| **B — what the record says** (this doc) | name parts, gender, birth date, birth place | Gramps person record | keeper approves |

Lane A already works and must stay instant — it is *your* presentation, and
nobody else's record. Lane B is the genealogical fact. Keeping the two
visibly separate is also the fix for the "two names" confusion: the UI can
finally say *"this is how the family sees you; that is what the record
says — want to propose a correction?"*

### Whitelist (v1)

`name_given`, `name_surname`, `name_prefix`, `name_suffix`, `name_nick`,
`gender`, birth date, birth place, plus a free-text note to the keeper.

**Explicitly out of scope:** relationships (parents, spouses, children),
death events, media, deletions, and any record other than your own claimed
one. Structural edits change *other people's* records — that is curation,
not self-description.

## 5. Mechanics

### Data model — `RecordProposal` (migration 0008)

Mirrors `PlacementRequest` (`models.py:256`) deliberately, so the keeper's
review surface can render both from one component.

```
id            str  pk
tree_id       str  indexed
profile_id    fk   social_profiles.id
person_handle str            # copied from the claim, never from the client
changes       json           # {field: new_value}, whitelist-validated
before        json           # snapshot at proposal time, for the diff
note          text | None
status        str            # pending | applied | dismissed
created_at / resolved_at / resolved_by
Index(tree_id, status)
Partial unique (tree_id, profile_id) where status = 'pending'
```

The partial unique index means **one open proposal per member** — no stacking
conflicting edits, and the DB adjudicates the race rather than the handler
(the same trick as `uq_profile_person_claim` and `uq_founding_pending`).

### Endpoints

| Method | Path | Who | Notes |
|---|---|---|---|
| `POST` | `/v1/record-proposals` | claimed member | `person_handle` is read from the caller's own claim — **never accepted from the body**. No claim → 403. |
| `GET` | `/v1/record-proposals` | keeper (all pending) / member (own) | |
| `POST` | `/v1/record-proposals/{id}/resolve` | keeper | `{status: applied \| dismissed}` |
| `DELETE` | `/v1/record-proposals/{id}` | proposer | withdraw while pending |

Keeper checks reuse `_require_keeper` (`placements.py:39`) — `EditOtherUser`,
the same permission that already gates invites and claim adjudication.

### Applying the change

The member never receives an elevated token. On approval the **social service
writes as admin** through the existing `_admin_request` helper
(`gramps_admin.py:54`), which already holds a cached admin token and refreshes
on 401. Three server-side gates before the write:

1. the proposal's `person_handle` equals the proposer's current claim,
2. every key in `changes` is on the whitelist,
3. the resolver holds `EditOtherUser` in *this* tree.

Then `PUT /api/people/{handle}` merging only whitelisted keys.

**Failure rule:** if the Gramps write fails, the proposal stays `pending` and
the endpoint returns 502. Never mark `applied` on a write that did not land —
a correction that silently evaporates is worse than one that was refused.

**Stale-diff rule:** if the record's current value differs from `before`,
someone else edited it since. Show the keeper the three-way state and make
them choose; do not clobber silently.

## 6. UX

- **Your own record, non-editor:** where the keeper sees **Edit**, you see
  **Suggest a correction** — a short form prefilled with the current values,
  whitelist fields only, plus "anything the keeper should know?".
- **Pending:** a quiet line on your record and in Settings — *"Your
  correction is with the keeper · sent Tuesday"* — with Withdraw.
- **Keeper:** one review list on the family page, beside placement requests,
  rendering a plain diff (`Ngọc Tú Nguyễn → Nguyễn Ngọc Tú`) with Apply /
  Dismiss. Batch-friendly: most families will see a handful, once.
- **Resolution:** a `Notification` row (the model exists, `models.py:280`) so
  the member learns the outcome without going looking.

## 7. Phasing

| Phase | Scope |
|---|---|
| **1** | name parts + gender + birth date; propose, review, apply; withdraw |
| **2** | birth place (Gramps places are objects, not strings — needs a picker), photo on the record |
| **3** | notifications on resolve, keeper digest, keeper-side "apply and thank" |

## 8. Test plan

Backend (`tests/test_record_proposals.py`):

- proposing without a claim → 403; proposing for a handle you did not claim
  is **unrepresentable** (the handle comes from the claim) — assert the body
  field is ignored if sent
- a non-whitelisted key (`family_list`, `death`) → 422
- resolving as a non-keeper → 403; cross-tree resolve → 404
- Gramps write fails → status stays `pending`, 502, nothing lost
- second pending proposal from the same member → 409 (partial unique index)
- `before` drifted since proposal → conflict surfaced, not applied
- applied proposal actually changes the Gramps record (admin round-trip)

Frontend: pure diff/whitelist helpers under `tests/unit/` (the vitest setup is
node-env, so keep the logic out of components).
