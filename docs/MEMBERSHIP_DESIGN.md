# Membership Design — One Account, Many Houses, Invited Like a Group

**Status:** approved (Option B from the multi-tree discussion) · implementing
**Companion:** `docs/MULTI_TREE_DESIGN.md` (the switcher + merged calendar this builds on)

## 1. The goal

One **VietFam account** per person. Family spaces behave like groups: an
admin shares an **invite link**, you tap **Accept**, and that family appears
in your switcher — no one ever "makes you a Gramps account" by hand, and you
never manage four passwords.

Upstream constraint (grampsweb.org/install_setup/multi-tree): *"each user is
(currently) tied to a single tree"*, usernames unique across trees. We do
**not** fork Gramps Web. Instead, vietfam-social becomes the identity +
membership service and provisions **shadow Gramps accounts** under the hood.

## 2. The pieces

```
VietFam account (email+password, lives in social)      ← the ONE account
   │
   ├── Membership (account ↔ tree ↔ role)              ← the "group members" list
   │      └── shadow Gramps user (vf-<acct>-<tree>)    ← invisible plumbing
   │
   └── Invite (link token, tree, role, label)          ← the Facebook-group invite
```

- **Identity token**: social mints its own JWT (HS256, same shared secret,
  `type: "identity"`, 30-day expiry) for account-level operations only. It
  can never be used against Gramps (Gramps rejects unknown claims shape) and
  Gramps tokens can never be used as identity (`type` differs).
- **House tokens** stay exactly what they were: Gramps-minted JWTs, one pair
  per house in the frontend session store. Nothing about the switcher,
  merged calendar, or cache isolation changes.

## 3. Shadow accounts — the trick that avoids the fork

On invite-accept, social calls the Gramps admin API to create a per-tree
user for the accepting account:

- **Username**: `vf-<account_id[:8]>-<tree_id[:8]>` — deterministic, unique
  across trees (satisfies the global-uniqueness rule), never shown to users.
- **Password**: `HMAC-SHA256(secret, "shadow:<account_id>:<tree_id>")` —
  **deterministic, never stored**. Social can always recompute it to log the
  shadow user in; it never leaves the server; there is nothing to leak from
  the DB.
- **Role**: from the invite (member / editor / owner → Gramps role ints).

Because passwords are recomputable, **any new device** just logs into the
VietFam account and asks for its houses: social re-logs-in each shadow user
and hands the frontend fresh token pairs. "Add a family" by password becomes
legacy; "sign in once per house" becomes "sign in once, period".

## 4. Endpoints (vietfam-social)

| Endpoint | Auth | Purpose |
|---|---|---|
| `POST /v1/auth/register` | open | create account → identity token |
| `POST /v1/auth/login` | open | → identity token |
| `GET /v1/me/account` | identity | who am I |
| `POST /v1/me/link-current-house` | identity **+ gramps** | claim your existing per-tree login as a membership (bootstrap for pre-membership users) |
| `GET /v1/me/memberships` | identity | your groups |
| `POST /v1/me/memberships/{id}/session` | identity | fresh house token pair (device restore / re-entry) |
| `POST /v1/invites` | gramps w/ `EditOtherUser` | admin creates an invite link for their tree |
| `GET /v1/invites/{id}` | open | preview: family label, role — the accept page before login |
| `POST /v1/invites/{id}/accept` | identity | provision shadow user, create membership, return house tokens |
| `DELETE /v1/invites/{id}` | gramps w/ `EditOtherUser` | revoke |

Invite authority is proved by the **Gramps token** (its `permissions` claim
contains `EditOtherUser` for tree owners) — an invite can only be minted by
someone who could have created users anyway.

## 5. Provisioning credential

Social holds one env-configured **site-admin** Gramps account
(`GRAMPS_ADMIN_USERNAME/PASSWORD`, role ADMIN) used solely to create shadow
users and demo trees. Server-side only, never exposed. Multi-server futures
would turn this into a per-server credential registry.

## 6. Deployment prerequisites

- `GRAMPSWEB_TREE="*"` (multi-tree mode) — login is unchanged for existing
  users (their user row already pins their tree).
- `GRAMPSWEB_MEDIA_PREFIX_TREE=true` + move existing media into
  `/app/media/<tree_id>/` (required so trees can't read each other's media).
- Registration page hidden in multi-tree mode (upstream disables the
  endpoint); joining happens via invites.

## 7. Failure & abuse notes

- Invite links are bearer capabilities: unguessable UUIDs, revocable,
  optional expiry. Treat like a group invite link — anyone with the link
  and a VietFam account can join until revoked.
- Accepting twice is idempotent (existing membership → fresh session).
- Removing a member (later phase): delete membership + disable shadow user.
- If upstream ever ships native one-user-many-trees: swap shadow
  provisioning for real token issuance; invites, memberships, and all UI
  stay identical.
