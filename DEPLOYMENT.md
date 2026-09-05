# Deploying VietFam

The **whole app is one `docker compose` stack** now — the Next.js frontend, the
Gramps Web API (with its celery worker + redis), and the vietfam-social service
(with its Postgres). No more starting backends by hand, and no separate repo to
deploy: `vietfam-social` is pulled in as a git submodule.

```
                       ┌──────────────────────────── one host ────────────────────────────┐
  browser ──►  :3000 frontend                                                              │
     │         :5555 grampsweb ──► grampsweb-celery ──► grampsweb-redis                     │
     └────────►:8001 social    ──► social-db (postgres)                                     │
                       └───────────────────────────────────────────────────────────────────┘
```

The frontend calls **both** backends from the browser, so their URLs are baked
into the frontend image at build time (localhost by default) and their ports are
published to the host.

---

## Quick start (local machine)

```bash
# 1. Get the code WITH the social submodule
git clone --recurse-submodules <this-repo> vietfam && cd vietfam
#   (already cloned without submodules? run:  git submodule update --init)

# 2. Secrets
cp .env.example .env
#   edit .env — at minimum set GRAMPS_JWT_SECRET and POSTGRES_PASSWORD:
#     GRAMPS_JWT_SECRET=$(openssl rand -hex 32)
#     POSTGRES_PASSWORD=$(openssl rand -hex 24)

# 3. (Optional) bring your existing tree over — see "Migrate your tree" below
./scripts/migrate-tree.sh        # then set GRAMPSWEB_TREE / DEFAULT_TREE_ID it prints

# 4. Build + run everything
docker compose up -d --build

# 5. Open the app
open http://localhost:3000
```

That's it. Six services come up: `frontend`, `grampsweb`, `grampsweb-celery`,
`grampsweb-redis`, `social`, `social-db`.

---

## The one secret that couples everything

`GRAMPS_JWT_SECRET` (in `.env`) is used **twice**: Gramps Web signs its JWTs with
it (`GRAMPSWEB_SECRET_KEY`), and social verifies them with it
(`GRAMPS_JWT_SECRET`). The compose file wires both from the single variable, so
they can't drift. If you ever set them by hand and they differ, **every social
request returns 401**. Generate a strong, stable value: `openssl rand -hex 32`.

---

## Migrate your tree (bring your current data)

Your existing tree (2204 people, plus your additions) was served by the
gramps-web-api devcontainer, which keeps its data on the host at
`/Users/vova/web-api/data`. The migration script copies the **family tree,
the user accounts, media, and the search index** into the stack's Docker
volumes, so the bundled Gramps boots with your real data and your existing
logins still work.

```bash
./scripts/migrate-tree.sh
```

It prints two values to put in `.env` so the stack finds the migrated tree:

```env
GRAMPSWEB_TREE=Gramps Web     # the migrated tree's name (must match)
DEFAULT_TREE_ID=691cb6ff      # the tree id — social scopes posts to this
```

Run the migration **before** the first `docker compose up`. Accounts carry over:
`owner`, `editor`, `contributor`, `member` (same passwords as before).

> Point it at a different data dir with `SRC=/path/to/data ./scripts/migrate-tree.sh`.

### …or start fresh instead

Skip the migration and the stack boots with an empty Gramps. On first visit,
register the first account (it becomes the **owner**), then import your own
`.gramps`/GEDCOM from the Gramps Web UI at `http://localhost:5555` or the
frontend's import flow. Leave `GRAMPSWEB_TREE=VietFam` and `DEFAULT_TREE_ID`
unset (its default is fine — the JWT carries the real tree id).

---

## Verify

```bash
docker compose ps                      # all six services Up (social/social-db healthy)
curl -s localhost:5555/api/metadata/   # Gramps API responds (may need a token)
curl -s localhost:8001/healthz         # -> {"status":"ok"}
```

1. Open `http://localhost:3000`, log in (`owner` / your password) → Home.
2. **Map** shows the migrated tree's places; **Search** returns people (try `nguyen`).
3. **Auth coupling / social:** open a person → Memories tab → post a memory →
   reload → it persists. That round-trip proves the shared JWT verifies against
   social. Equivalent check from the shell (token from the browser's
   localStorage after login):
   ```bash
   curl -H "Authorization: Bearer $TOKEN" localhost:8001/v1/me/profile   # -> 200
   ```

---

## Everyday operations

```bash
docker compose up -d --build      # (re)build + start
docker compose logs -f frontend   # tail one service
docker compose down               # stop (volumes/data kept)
docker compose down -v            # stop AND PERMANENTLY DELETE every family record,
                                  # photo, and account — only ever run this with a
                                  # verified backup in hand (see Backups below)
docker compose build frontend     # rebuild only the frontend (after changing NEXT_PUBLIC_* in .env)
```

Data lives in named volumes (`vietfam_grampsweb_db`, `vietfam_grampsweb_users`,
`vietfam_grampsweb_media`, `vietfam_social_pg`, …) and survives `down`. Update
the social backend with `git submodule update --remote vietfam-social` then
`docker compose build social`.

---

## Backups

The stack's volumes hold irreplaceable things: the family trees, every photo,
every account, every post. `scripts/backup.sh` snapshots all of it:

```bash
scripts/backup.sh                    # -> backups/<UTC timestamp>/  (~20 MB today)
scripts/restore.sh backups/<t> --test   # PROVE it restores, in a throwaway stack
scripts/restore.sh backups/<t> --yes    # the real thing: replace live data
```

What a snapshot contains: a `pg_dump` of the social Postgres; tars of the
Gramps tree/user/media/index volumes (gramps is paused for the seconds the
sqlite volumes are read, so archives can't be torn); social's uploaded photos;
`houses/<tree_id>.gramps`, one export per family (see below); and `.env` —
because losing `GRAMPS_JWT_SECRET` permanently orphans every shadow account,
the secret is as much data as the trees are.

### Restoring one family

`restore.sh` is all-or-nothing: it rewinds **every** family on the box to the
snapshot. That is right for a dead disk and wrong for the far commoner case —
one keeper mass-deletes people, or an import mangles their tree — where
rewinding forty uninvolved families to fix one is a cure nobody would accept.
So every snapshot also carries `houses/<tree_id>.gramps`, a complete export of
each tree (`houses/index.tsv` maps the ids to family names).

Restoring one house needs no downtime and touches nobody else:

```bash
curl -X POST "$API/api/importers/gramps/file/restore?dry_run=1" \
     -H "Authorization: Bearer <a token for THAT house>" \
     --data-binary @backups/<stamp>/houses/<tree_id>.gramps
```

Drop `dry_run=1` to do it for real. Upstream's restore endpoint resets the tree
named by the token's own `tree` claim, so it *cannot* reach another family.
Photos come back separately — extract `./<tree_id>/` out of `grampsweb_media.tgz`.

Do **not** restore `grampsweb_users.tgz` or `grampsweb_index.tgz` for a single
house: both are single files shared by every family on the box, so restoring
either rolls back everyone's logins or everyone's search index. The tree export
does not carry social's rows (posts, giỗ, chi) either — those stay whole-database.

Retention is by count (`KEEP=30 scripts/backup.sh`, default 14). Backups land
on the **same disk** — schedule the script (cron on a server) and sync
`backups/` off-host:

```cron
0 3 * * *  cd /srv/vietfam && scripts/backup.sh >> backups/backup.log 2>&1
0 4 * * *  rsync -a --delete /srv/vietfam/backups/ backup-host:vietfam-backups/
```

Run a `--test` restore after the first backup and then occasionally — an
untested backup is a hope, not a backup. The test never touches live data.

---

## Deploying to a real server

One domain, path-routed through caddy (`deploy/Caddyfile`): the site, the
Gramps API (`/api/*`) and social (`/social/*`, prefix stripped) share a single
origin — one DNS record, one auto-renewed certificate, no CORS. The backends'
published ports bind to loopback only, so nothing on the public interface
bypasses the proxy.

1. **DNS**: point an A/AAAA record for your domain at the server.
2. **`.env`**: fill the production block from `.env.example` — `DOMAIN`, the
   three `https://` URLs, `GRAMPSWEB_BASE_URL` — plus the usual secrets and
   `GRAMPS_ADMIN_USERNAME` / `GRAMPS_ADMIN_PASSWORD` (a real Gramps owner
   account; **without it every invite, founding, and device-restore fails**):
   ```env
   DOMAIN=family.example.com
   FRONTEND_ORIGIN=https://family.example.com
   NEXT_PUBLIC_API_URL=https://family.example.com
   NEXT_PUBLIC_SOCIAL_API_URL=https://family.example.com/social
   GRAMPSWEB_BASE_URL=https://family.example.com
   ```
3. **Build with the real URLs baked in** — they're inlined at build time, so a
   plain `up -d` after editing `.env` would keep serving localhost:
   ```bash
   docker compose build frontend
   ```
4. **Start with the prod profile** (adds caddy; a plain `up` never does):
   ```bash
   docker compose --profile prod up -d
   ```
5. **Back up from day one**: run `scripts/backup.sh`, prove it with
   `scripts/restore.sh <snapshot> --test`, then put both the backup and an
   off-host sync on cron (see Backups above).

Keep `GRAMPS_JWT_SECRET` stable forever: it doesn't just sign sessions, it
derives every shadow account's Gramps password — rotation locks every member
out permanently.

The gramps image is pinned by digest in `docker-compose.yml`; upgrade it
deliberately (pull, test, update the digest), never by accident.

---

## Known follow-up

`next build` currently runs with `typescript.ignoreBuildErrors` /
`eslint.ignoreDuringBuilds` on (`next.config.ts`) to ship past ~173 pre-existing,
type-only errors in legacy CRUD pages (citations/events/families/notes/places/
sources) that aren't in the VietFam nav. The app runs fine; production type/lint
gating is off until those are cleaned up — ideally by deleting the unused pages.
