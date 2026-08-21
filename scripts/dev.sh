#!/usr/bin/env bash
#
# Start the app for local development, in the right order, every time.
#
# Development runs a SPLIT stack: the backends live in Docker, the frontend
# runs on the host so you get hot reload. This script owns that split.
#
#   scripts/dev.sh            services + `next dev` in the foreground (default)
#   scripts/dev.sh services   backends only — for `npm run dev:next`, tests, curl
#   scripts/dev.sh status     what's up, what's answering
#   scripts/dev.sh stop       stop the whole stack (Docker Desktop stays running)
#
# The three things it gets right that a bare `npm run dev` cannot:
#
#   1. The Docker daemon. Every backend is a container; with the daemon down
#      the UI loads and renders *empty*. No error, no failed build — the app
#      just has no data. That is the #1 "why is it blank" cause here.
#
#   2. The :3000 collision. The compose `frontend` service publishes the same
#      port as the host dev server, and it carries `restart: always` — so it
#      comes back on its own every time Docker Desktop starts. This stops it
#      before the dev server binds. Note it is a BAKED build with no source
#      mounts, so if you ever hit :3000 and see stale UI, you are looking at
#      that container, not your code.
#
#   3. Readiness. `docker compose up -d` returns long before Gramps can answer
#      a query. Starting the dev server first means the first page loads race
#      the API and fail. This waits for both backends to respond.
#
# Ports: frontend :3000 (host) · gramps api :5555 · social :8001
set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT="${COMPOSE_PROJECT_NAME:-vietfam}"
PORT="${PORT:-3000}"
GRAMPS_URL="${GRAMPS_URL:-http://localhost:5555/api/metadata/}"
SOCIAL_URL="${SOCIAL_URL:-http://localhost:8001/healthz}"

# Backend services only. `frontend` is deliberately absent — see note 2 above.
SERVICES=(grampsweb grampsweb-celery grampsweb-redis socialdb social)

compose() { docker compose -p "$PROJECT" "$@"; }

# An HTTP code — any code — means the service is listening. Gramps answers 401
# on /api/metadata/ without a token, and that is a perfectly healthy 401.
# curl already prints 000 on a failed connection, so the fallback REPLACES its
# output rather than appending to it — `|| echo 000` would yield "000000", which
# is not "000", and every readiness wait would pass instantly.
probe() {
  local code
  code=$(curl -s -o /dev/null -m 3 -w '%{http_code}' "$1" 2>/dev/null) || code=000
  printf '%s' "${code:-000}"
}

ensure_env() {
  [ -f .env ] || {
    echo "✗ No .env — the stack needs its secrets:" >&2
    echo "    cp .env.example .env   # then fill GRAMPS_JWT_SECRET + POSTGRES_PASSWORD" >&2
    exit 1
  }
}

ensure_daemon() {
  if docker info >/dev/null 2>&1; then
    echo "  ✓ docker daemon"
    return
  fi
  if [ "$(uname -s)" != "Darwin" ] || [ ! -d /Applications/Docker.app ]; then
    echo "✗ Docker daemon is not running — start it, then re-run." >&2
    exit 1
  fi
  echo "  … docker daemon down, starting Docker Desktop"
  open -a Docker
  local waited=0
  until docker info >/dev/null 2>&1; do
    [ "$waited" -ge 180 ] && { echo "✗ Docker did not come up in 180s." >&2; exit 1; }
    sleep 2; waited=$((waited + 2))
  done
  echo "  ✓ docker daemon (${waited}s)"
}

# Take :3000 back from the compose frontend, which restart:always brings up
# with the daemon. A manual stop sticks until something explicitly starts it.
free_port() {
  if compose ps --status running --format '{{.Service}}' 2>/dev/null | grep -qx frontend; then
    echo "  … stopping the compose frontend (it holds :$PORT)"
    compose stop frontend >/dev/null
  fi
  local holder
  holder=$(lsof -nP -iTCP:"$PORT" -sTCP:LISTEN -t 2>/dev/null | head -1 || true)
  if [ -n "$holder" ]; then
    echo "✗ Port $PORT is held by pid $holder ($(ps -p "$holder" -o comm= 2>/dev/null))." >&2
    echo "  Stop it, or run with a different port:  PORT=3001 scripts/dev.sh" >&2
    exit 1
  fi
  echo "  ✓ :$PORT free"
}

wait_http() { # <url> <label> <timeout> [optional]
  local url=$1 label=$2 timeout=$3 optional=${4:-} waited=0 code
  while :; do
    code=$(probe "$url")
    [ "$code" != "000" ] && { echo "  ✓ $label — HTTP $code"; return 0; }
    if [ "$waited" -ge "$timeout" ]; then
      if [ -n "$optional" ]; then
        echo "  ! $label never answered (${timeout}s) — continuing without it" >&2
        return 0
      fi
      echo "✗ $label never answered at $url (${timeout}s)." >&2
      echo "  Logs:  docker compose -p $PROJECT logs --tail 50" >&2
      return 1
    fi
    sleep 2; waited=$((waited + 2))
  done
}

start_services() {
  ensure_env
  echo "▸ Docker"
  ensure_daemon
  echo "▸ Backends"
  compose up -d "${SERVICES[@]}"
  echo "▸ Readiness"
  wait_http "$GRAMPS_URL" "gramps api :5555" 180
  wait_http "$SOCIAL_URL" "social   :8001" 90 optional
}

case "${1:-up}" in
  up)
    start_services
    free_port
    echo "▸ Frontend (hot reload)  →  http://localhost:$PORT"
    exec npx next dev --port "$PORT"
    ;;
  services)
    start_services
    echo "▸ Backends ready. Frontend: npm run dev:next"
    ;;
  status)
    docker info >/dev/null 2>&1 || { echo "docker daemon: DOWN"; exit 1; }
    compose ps --format 'table {{.Service}}\t{{.Status}}\t{{.Ports}}'
    echo
    echo "gramps api :5555  HTTP $(probe "$GRAMPS_URL")   (401 = up, needs a token)"
    echo "social     :8001  HTTP $(probe "$SOCIAL_URL")"
    echo "frontend   :$PORT  HTTP $(probe "http://localhost:$PORT/")"
    ;;
  stop)
    docker info >/dev/null 2>&1 || { echo "docker daemon already down"; exit 0; }
    compose stop
    echo "✓ stack stopped (data volumes untouched)"
    ;;
  *)
    sed -n '3,20p' "$0" | sed 's/^# \{0,1\}//'
    exit 1
    ;;
esac
