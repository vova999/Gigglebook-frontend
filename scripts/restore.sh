#!/usr/bin/env bash
#
# Restore a scripts/backup.sh snapshot — or PROVE one restores, without
# touching the live stack.
#
#   scripts/restore.sh backups/<timestamp> --test
#       Restores into a throwaway compose project (vietfam-restore-test):
#       no host ports, reuses already-built images, boots socialdb + social +
#       grampsweb, verifies the data (account count, person count per tree,
#       social /healthz), then tears everything down. The live stack is never
#       touched. Run this after your first backup, and any time you want to
#       sleep well.
#
#   scripts/restore.sh backups/<timestamp> --yes
#       THE REAL THING: replaces the live stack's data with the snapshot.
#       Irreversible — everything written since the snapshot is gone. The
#       stack is stopped, every backed-up volume is emptied and reloaded,
#       Postgres is restored, and the stack is started again.
#
# The snapshot's own .env drives a --test run (compose needs the secrets to
# interpolate); a live restore uses the .env already in the repo root.

set -euo pipefail
cd "$(dirname "$0")/.."

BACKUP=${1:-}
MODE=${2:-}
[ -n "$BACKUP" ] && [ -d "$BACKUP" ] || {
  echo "Usage: scripts/restore.sh backups/<timestamp> --test|--yes" >&2; exit 1; }
[ -f "$BACKUP/manifest.txt" ] || { echo "$BACKUP has no manifest.txt — not a backup dir." >&2; exit 1; }
ABS_BACKUP=$(cd "$BACKUP" && pwd)

pg_user=$(grep -E '^postgres_user: ' "$BACKUP/manifest.txt" | cut -d' ' -f2)
pg_db=$(grep -E '^postgres_db: ' "$BACKUP/manifest.txt" | cut -d' ' -f2)
VOLUMES=(grampsweb_db grampsweb_users grampsweb_secret grampsweb_media social_media grampsweb_index)

load_volume() { # <project> <volume suffix>
  docker run --rm \
    -v "$1_$2":/dst \
    -v "$ABS_BACKUP":/backup:ro \
    alpine sh -c "find /dst -mindepth 1 -delete && tar xzf /backup/$2.tgz -C /dst"
  echo "  restored $2"
}

verify() { # <compose args...>
  echo "Verifying:"
  echo "  social accounts: $("$@" exec -T socialdb psql -tA -U "$pg_user" -d "$pg_db" \
    -c 'select count(*) from accounts')"
  "$@" exec -T grampsweb python3 - <<'PY'
import glob, sqlite3
for db in sorted(glob.glob('/root/.gramps/grampsdb/*/sqlite.db')):
    tree = db.split('/')[-2]
    n = sqlite3.connect(db).execute('select count(*) from person').fetchone()[0]
    print(f'  tree {tree}: {n} people')
PY
  "$@" exec -T social python -c \
    "import urllib.request; r=urllib.request.urlopen('http://localhost:8001/healthz'); print('  social /healthz:', r.status)"
}

case "$MODE" in
--test)
  P=vietfam-restore-test
  dc() { docker compose -p $P --env-file "$ABS_BACKUP/.env" \
         -f docker-compose.yml -f deploy/restore-test.override.yml "$@"; }
  trap 'echo "Tearing down $P"; dc down -v --remove-orphans >/dev/null 2>&1 || true' EXIT
  echo "Test-restoring $BACKUP into throwaway project '$P'"
  for v in "${VOLUMES[@]}"; do load_volume $P "$v"; done
  dc up -d socialdb
  until dc exec -T socialdb pg_isready -q -U "$pg_user"; do sleep 1; done
  gunzip -c "$BACKUP/social_pg.sql.gz" | dc exec -T socialdb psql -q -U "$pg_user" -d "$pg_db" >/dev/null
  echo "  restored social_pg"
  dc up -d --no-build social grampsweb
  until dc ps --status running --format '{{.Service}}' | grep -q '^social$' && \
        dc exec -T social python -c "import urllib.request as u; u.urlopen('http://localhost:8001/healthz')" 2>/dev/null; do sleep 2; done
  verify dc
  echo "RESTORE TEST PASSED — snapshot $BACKUP is restorable."
  ;;
--yes)
  P=vietfam
  echo "About to REPLACE the live stack's data with $BACKUP."
  echo "Everything written since that snapshot will be lost. Ctrl-C now to abort."
  sleep 8
  dc() { docker compose -p $P "$@"; }
  echo "Stopping the stack"
  dc down
  for v in "${VOLUMES[@]}"; do load_volume $P "$v"; done
  dc up -d socialdb
  until dc exec -T socialdb pg_isready -q -U "$pg_user"; do sleep 1; done
  gunzip -c "$BACKUP/social_pg.sql.gz" | dc exec -T socialdb psql -q -U "$pg_user" -d "$pg_db" >/dev/null
  echo "  restored social_pg"
  echo "Starting the stack"
  dc up -d
  sleep 5
  verify dc
  echo "LIVE RESTORE COMPLETE from $BACKUP."
  ;;
*)
  echo "Refusing to guess: pass --test (throwaway verification) or --yes (replace live data)." >&2
  exit 1
  ;;
esac
