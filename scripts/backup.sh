#!/usr/bin/env bash
#
# Back up everything a family would cry over.
#
# What it captures, and how:
#   social Postgres   -> pg_dump --clean          (consistent by design)
#   grampsweb_db      -> tar, gramps PAUSED       (the family trees, sqlite)
#   grampsweb_users   -> tar, gramps PAUSED       (auth accounts, sqlite)
#   grampsweb_secret  -> tar, gramps PAUSED       (tiny)
#   grampsweb_media   -> tar                      (photos / documents)
#   social_media      -> tar                      (uploaded feed photos)
#   grampsweb_index   -> tar                      (search index; rebuildable,
#                                                  but restoring beats reindexing)
#   .env              -> copied, mode 600. Losing GRAMPS_JWT_SECRET permanently
#                        orphans every shadow account — the secret IS data.
#
# The gramps containers are `docker compose pause`d only for the seconds the
# sqlite volumes are tarred, so no write can straddle an archive. Redis and
# the thumbnail/cache volumes are skipped (rebuildable).
#
# Usage:    scripts/backup.sh              ->  backups/<UTC-timestamp>/
#           KEEP=30 scripts/backup.sh      retention by count (default 14)
# Restore:  scripts/restore.sh backups/<timestamp>        (see that script)
#
# Backups land on the SAME machine. Sync backups/ off-host (rsync, rclone,
# a cloud bucket — anywhere that survives this disk dying), and remember the
# copies contain real secrets and the family's private data.

set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT=${PROJECT:-vietfam}
KEEP=${KEEP:-14}
STAMP=$(date -u +%Y-%m-%dT%H-%M-%SZ)
DEST="backups/$STAMP"
ABS_DEST="$PWD/$DEST"

[ -f .env ] || { echo "No .env here — run from the repo root of the live stack." >&2; exit 1; }
docker compose -p "$PROJECT" ps --status running --format '{{.Name}}' | grep -q socialdb ||
  { echo "Stack '$PROJECT' is not running (socialdb not up) — start it first." >&2; exit 1; }

pg_user=$(grep -E '^POSTGRES_USER=' .env | cut -d= -f2- || true)
pg_db=$(grep -E '^POSTGRES_DB=' .env | cut -d= -f2- || true)
pg_user=${pg_user:-vietfam}
pg_db=${pg_db:-vietfam_social}

mkdir -p "$DEST"
echo "Backing up stack '$PROJECT' -> $DEST"

# 1. Social Postgres — consistent snapshot, no pause needed.
docker compose -p "$PROJECT" exec -T socialdb \
  pg_dump --clean --if-exists -U "$pg_user" -d "$pg_db" | gzip > "$DEST/social_pg.sql.gz"
echo "  social_pg.sql.gz        ($(du -h "$DEST/social_pg.sql.gz" | cut -f1 | tr -d ' '))"

tar_volume() { # <volume suffix>
  docker run --rm \
    -v "${PROJECT}_$1":/src:ro \
    -v "$ABS_DEST":/backup \
    alpine tar czf "/backup/$1.tgz" -C /src .
  echo "  $1.tgz  ($(du -h "$DEST/$1.tgz" | cut -f1 | tr -d ' '))"
}

# 2. The sqlite volumes — pause gramps so nothing writes mid-tar.
paused=0
unpause() { [ "$paused" = 1 ] && docker compose -p "$PROJECT" unpause grampsweb grampsweb-celery >/dev/null 2>&1 || true; }
trap unpause EXIT
docker compose -p "$PROJECT" pause grampsweb grampsweb-celery >/dev/null
paused=1
tar_volume grampsweb_db
tar_volume grampsweb_users
tar_volume grampsweb_secret
docker compose -p "$PROJECT" unpause grampsweb grampsweb-celery >/dev/null
paused=0
trap - EXIT

# 3. Plain-file volumes — safe to tar live.
tar_volume grampsweb_media
tar_volume social_media
tar_volume grampsweb_index

# 4. The config that makes the data usable.
install -m 600 .env "$DEST/.env"
{
  echo "created_utc: $STAMP"
  echo "project: $PROJECT"
  echo "git_commit: $(git rev-parse HEAD 2>/dev/null || echo unknown)"
  echo "grampsweb_image: $(docker compose -p "$PROJECT" images grampsweb --format '{{.Repository}}:{{.Tag}} {{.ID}}' 2>/dev/null | head -1)"
  echo "postgres_user: $pg_user"
  echo "postgres_db: $pg_db"
} > "$DEST/manifest.txt"

# 5. Retention: keep the newest $KEEP.
ls -1dt backups/*/ 2>/dev/null | tail -n +"$((KEEP + 1))" | while read -r old; do
  rm -rf "$old" && echo "  pruned ${old%/}"
done

echo "Done: $DEST  (total $(du -sh "$DEST" | cut -f1 | tr -d ' '))"
echo "Now sync backups/ somewhere off this machine."
