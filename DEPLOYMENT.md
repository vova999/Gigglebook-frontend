# Deploying VietFam

VietFam is **three** services that must all be reachable over HTTPS in
production:

| Service | Repo | Role | Port |
|---|---|---|---|
| **Gramps Web API** | (upstream Gramps Web) | Genealogy data + **issues the JWTs** | 5000/5555 |
| **vietfam-social** | `/Users/vova/vietfam-social` | Feed / replies / hearts / memory walls | 8001 |
| **Frontend** | this repo (`gramps-web-next`) | Next.js UI | 3000 |

The frontend talks to **both** backends directly from the browser. Auth is a
**shared-secret JWT**: Gramps Web signs the token, and vietfam-social only
*verifies* it with the **same secret**. Get that one fact right and the rest is
plumbing.

```
        ┌─────────────┐   login + genealogy data   ┌──────────────────┐
        │  Frontend   │ ─────────────────────────► │  Gramps Web API  │
        │  (Next.js)  │ ◄───────── JWT ──────────── │  (issues JWT)    │
        └─────┬───────┘                             └──────────────────┘
              │  same JWT in Authorization header              │ shares
              │  feed / memories                               │ GRAMPSWEB_SECRET_KEY
              ▼                                                 ▼
        ┌──────────────────┐  verifies JWT with GRAMPS_JWT_SECRET
        │  vietfam-social  │  (== GRAMPSWEB_SECRET_KEY)
        │  + Postgres      │
        └──────────────────┘
```

---

## 0. Before you build (blocking)

- **Commit both repos.** Both have uncommitted work; nothing deploys from a
  dirty tree.
- **Run the gates:**
  - Frontend: `npm run typecheck && npm run lint && npm run build`
  - Backend: `cd ../vietfam-social && pytest && ruff check`
- ⚠️ **Known blocker:** `app/(main)/people/[handle]/page.tsx` has pre-existing
  TypeScript errors (the `usePerson`/`useFamily` return-type union). `next build`
  fails on type errors — fix these before the image will build, or the build
  step will not complete.

---

## 1. The shared JWT secret (the #1 gotcha)

In production, set the **same** value in both places:

- Gramps Web: `GRAMPSWEB_SECRET_KEY=<strong-random-value>`
- vietfam-social: `GRAMPS_JWT_SECRET=<the exact same value>`

If they differ, every social request returns **401**. Gramps Web's secret must
also be **explicit and stable** — if it regenerates on restart, both Gramps
logins *and* social auth break.

Generate one: `openssl rand -hex 32`

---

## 2. Gramps Web API

Deploy per its own upstream docs, but for VietFam specifically:

- Set an explicit, stable `GRAMPSWEB_SECRET_KEY` (see §1).
- Allow the frontend origin in its CORS config.
- Serve over HTTPS at a stable hostname (e.g. `https://gramps.example.com`).

---

## 3. vietfam-social backend

A production compose file is provided: **`docker-compose.prod.yml`** (in the
`vietfam-social` repo). It requires every secret with no insecure default and
fails fast if one is missing.

```bash
cd /Users/vova/vietfam-social

# Provide secrets via a .env file next to the compose file (or the environment):
cat > .env <<'EOF'
POSTGRES_PASSWORD=<strong-random>
GRAMPS_JWT_SECRET=<same as Gramps GRAMPSWEB_SECRET_KEY>
DEFAULT_TREE_ID=<your tree id>
CORS_ORIGINS=https://vietfam.example.com
EOF

docker compose -f docker-compose.prod.yml up -d --build
```

Notes:
- The image entrypoint runs **`alembic upgrade head`** automatically before
  serving, so the schema is created/migrated on deploy.
- The api binds to **`127.0.0.1:8001`** only — put a TLS reverse proxy
  (Caddy/Traefik/nginx) in front of it at e.g. `https://social.example.com`.
- **Managed Postgres (recommended):** delete the `db` service from
  `docker-compose.prod.yml` and point `DATABASE_URL` at the managed instance.
  Set a backup policy on it.
- Liveness probe: `GET /healthz`.
- Optional: seed demo content — `python scripts/seed.py --tree <id>` (tree id
  must match the JWT's `tree` claim).

---

## 4. Frontend (Next.js)

A multi-stage **`Dockerfile`** and **`.dockerignore`** are provided, and
`next.config.ts` now emits a standalone bundle (`output: 'standalone'`).

⚠️ **`NEXT_PUBLIC_*` vars are inlined at BUILD time**, not runtime. The public
backend URLs must be passed as build args so they end up in the client bundle:

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_URL=https://gramps.example.com \
  --build-arg NEXT_PUBLIC_SOCIAL_API_URL=https://social.example.com \
  -t vietfam-web .

docker run -p 3000:3000 vietfam-web
```

- Leaving `NEXT_PUBLIC_SOCIAL_API_URL` unset builds the app in **mock mode**
  (the built-in design-parity demo feed) — fine for a static preview, but the
  feed will not persist.
- Put a TLS reverse proxy in front, or deploy to a Node host / Vercel / Netlify.
  On Vercel/Netlify you don't need the Dockerfile — set the two
  `NEXT_PUBLIC_*` vars in the project's build env instead.

---

## 5. Verify in production

1. **Auth coupling:**
   ```bash
   # token = value from the frontend's localStorage after logging in
   curl -H "Authorization: Bearer $TOKEN" https://social.example.com/v1/me/profile
   ```
   Expect `200` with your username and tree. A `401` means the secrets don't
   match (§1).
2. **Anchor loop:** log into the frontend, compose a memory tagged to a person,
   reload → it persists and appears on that person's Memory Wall.
3. **Health:** `curl https://social.example.com/healthz` → `200`.

---

## Still not provided (decide per your hosting)

- CI/CD pipelines (no `.github/workflows` in either repo).
- TLS reverse proxy / domain config (environment-specific).
- Secrets manager wiring, log aggregation, error tracking, DB backups.
