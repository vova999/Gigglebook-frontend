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
#   houses/<tree>.gramps -> gramps CLI export      (ONE FILE PER FAMILY, so a
#                                                  single house can be rolled
#                                                  back without rewinding the
#                                                  others — see below)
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
# RESTORING ONE FAMILY, with the stack up and nobody else touched:
#
#   curl -X POST "$API/api/importers/gramps/file/restore" \
#        -H "Authorization: Bearer <a token for THAT house>" \
#        --data-binary @backups/<stamp>/houses/<tree_id>.gramps
#
# Upstream's RestoreFileResource resets the tree named by the token's own
# `tree` claim, so it cannot reach another family. Add ?dry_run=1 to rehearse.
# Photos come back separately: extract ./<tree_id>/ out of grampsweb_media.tgz.
# Do NOT restore grampsweb_users.tgz or grampsweb_index.tgz for one house —
# both are single files shared by every family on the box.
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

# The image the stack actually runs; the export container below must be the
# same Gramps, and this reads it off the live container rather than guessing.
GRAMPS_IMAGE=$(docker inspect "$(docker compose -p "$PROJECT" ps -q grampsweb)" \
                 --format '{{.Config.Image}}' 2>/dev/null || true)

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

# 4. One .gramps file per family — the only artifact here that can be restored
# for a SINGLE house. Everything above is whole-volume: rolling one family back
# from a tarball would rewind every other family to this timestamp, which is
# why in practice nobody ever runs it.
#
# Deliberately OUTSIDE the pause window. tar needed the pause because it is not
# transactional; a Gramps export is an ordinary sqlite read, and sqlite hands a
# reader a consistent snapshot even while grampsweb writes. That keeps the
# stack's downtime flat instead of growing with every family we sign up — which
# matters precisely at the scale where per-house restore starts to matter.
#
# The volume goes in read-only: a backup must not be able to mutate the data
# it is backing up.
export_houses() {
  [ -n "$GRAMPS_IMAGE" ] || { echo "  ! grampsweb container not found — no per-house exports" >&2; return; }
  mkdir -p "$ABS_DEST/houses"
  docker run --rm -v "${PROJECT}_grampsweb_db":/src:ro alpine sh -c \
    'for d in /src/*/; do [ -f "$d/sqlite.db" ] || continue; printf "%s\t%s\n" "$(basename "$d")" "$(cat "$d/name.txt" 2>/dev/null)"; done' \
    > "$ABS_DEST/houses/index.tsv"
  while IFS="$(printf '\t')" read -r tree name; do
    [ -n "$tree" ] || continue
    if docker run --rm --entrypoint gramps \
         -v "${PROJECT}_grampsweb_db":/root/.gramps/grampsdb:ro \
         -v "$ABS_DEST/houses":/out \
         "$GRAMPS_IMAGE" -O "/root/.gramps/grampsdb/$tree" -e "/out/$tree.gramps" \
         >/dev/null 2>&1; then
      echo "  houses/$tree.gramps  ($(du -h "$DEST/houses/$tree.gramps" | cut -f1 | tr -d ' '))  $name"
    else
      echo "  ! per-house export FAILED for $tree ($name)" >&2
    fi
  done < "$ABS_DEST/houses/index.tsv"
}
export_houses

# 5. The config that makes the data usable.
install -m 600 .env "$DEST/.env"
{
  echo "created_utc: $STAMP"
  echo "project: $PROJECT"
  echo "git_commit: $(git rev-parse HEAD 2>/dev/null || echo unknown)"
  echo "grampsweb_image: ${GRAMPS_IMAGE:-unknown}"
  echo "postgres_user: $pg_user"
  echo "postgres_db: $pg_db"
  echo "houses: $(ls -1 "$DEST/houses"/*.gramps 2>/dev/null | wc -l | tr -d ' ')"
} > "$DEST/manifest.txt"

# 6. Retention: keep the newest $KEEP.
ls -1dt backups/*/ 2>/dev/null | tail -n +"$((KEEP + 1))" | while read -r old; do
  rm -rf "$old" && echo "  pruned ${old%/}"
done

echo "Done: $DEST  (total $(du -sh "$DEST" | cut -f1 | tr -d ' '))"
echo "Now sync backups/ somewhere off this machine."
