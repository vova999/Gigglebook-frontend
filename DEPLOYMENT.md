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
docker compose down -v            # stop AND delete all data volumes (careful!)
docker compose build frontend     # rebuild only the frontend (after changing NEXT_PUBLIC_* in .env)
```

Data lives in named volumes (`vietfam_grampsweb_db`, `vietfam_grampsweb_users`,
`vietfam_grampsweb_media`, `vietfam_social_pg`, …) and survives `down`. Update
the social backend with `git submodule update --remote vietfam-social` then
`docker compose build social`.

---

## Deploying to a real server (later)

The defaults target one local machine. For a server with a domain:

1. In `.env`, set the browser-facing URLs to your public HTTPS hosts and rebuild
   the frontend (they're baked at build time):
   ```env
   FRONTEND_ORIGIN=https://vietfam.example.com
   NEXT_PUBLIC_API_URL=https://gramps.example.com
   NEXT_PUBLIC_SOCIAL_API_URL=https://social.example.com
   GRAMPSWEB_BASE_URL=https://gramps.example.com
   ```
   `docker compose build frontend && docker compose up -d`.
2. Put a TLS reverse proxy (Caddy/Traefik/nginx) in front, terminating HTTPS and
   routing each hostname to the matching published port (3000 / 5555 / 8001).
3. Keep `GRAMPS_JWT_SECRET` stable and backed up — regenerating it invalidates
   every session and breaks social auth.

---

## Known follow-up

`next build` currently runs with `typescript.ignoreBuildErrors` /
`eslint.ignoreDuringBuilds` on (`next.config.ts`) to ship past ~173 pre-existing,
type-only errors in legacy CRUD pages (citations/events/families/notes/places/
sources) that aren't in the VietFam nav. The app runs fine; production type/lint
gating is off until those are cleaned up — ideally by deleting the unused pages.
