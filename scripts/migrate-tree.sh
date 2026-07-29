#!/usr/bin/env bash
#
# One-time migration: copy your existing Gramps Web tree (family data, user
# accounts, media, and search index) into the bundled stack's Docker volumes.
#
# Your current tree was served by the gramps-web-api devcontainer, which stores
# its data on the host at:  /Users/vova/web-api/data
# This copies that data into the `vietfam` compose project's named volumes so
# `docker compose up` boots with your real tree (2204 people) and logins intact.
#
# Run this BEFORE the first `docker compose up`, from the repo root:
#   ./scripts/migrate-tree.sh
#
# Safe to re-run (it overwrites the volume contents from the source each time).
set -euo pipefail

SRC="${SRC:-/Users/vova/web-api/data}"
PROJECT="${COMPOSE_PROJECT_NAME:-vietfam}"

# Map source dir -> destination volume (volume mounts at the image's data path).
copy() { # <src-subpath> <volume-suffix>
  local src="$SRC/$1" vol="${PROJECT}_$2"
  if [ ! -e "$src" ]; then
    echo "  ! skip $1 (not found at $src)"
    return
  fi
  docker volume create "$vol" >/dev/null
  echo "  → $1  ->  volume $vol"
  # `.` copies contents (incl. dotfiles); -a preserves the tree layout.
  docker run --rm \
    -v "$vol":/dest \
    -v "$src":/src:ro \
    alpine sh -c 'rm -rf /dest/* /dest/..?* /dest/.[!.]* 2>/dev/null; cp -a /src/. /dest/'
}

echo "Migrating Gramps tree from: $SRC"
echo "Into compose project:       $PROJECT"
[ -d "$SRC/grampsdb" ] || { echo "ERROR: $SRC/grampsdb not found. Set SRC=/path/to/data and retry."; exit 1; }

copy grampsdb    grampsweb_db      # the family tree (/root/.gramps/grampsdb)
copy media       grampsweb_media   # photos / documents (/app/media)
copy indexdir    grampsweb_index   # full-text search index (/app/indexdir)

# users.sqlite is a single file, not a dir — copy it explicitly into the volume.
if [ -f "$SRC/users.sqlite" ]; then
  docker volume create "${PROJECT}_grampsweb_users" >/dev/null
  docker run --rm \
    -v "${PROJECT}_grampsweb_users":/dest \
    -v "$SRC":/src:ro \
    alpine sh -c 'cp -a /src/users.sqlite /dest/users.sqlite'
  echo "  → users.sqlite  ->  volume ${PROJECT}_grampsweb_users"
fi

TREE_ID="$(basename "$(find "$SRC/grampsdb" -maxdepth 1 -mindepth 1 -type d | head -1)")"
TREE_NAME="$(cat "$SRC/grampsdb/$TREE_ID/name.txt" 2>/dev/null || echo 'Gramps Web')"

cat <<EOF

Done. Set these in your .env so the stack finds the migrated tree:

  GRAMPSWEB_TREE=$TREE_NAME
  DEFAULT_TREE_ID=$TREE_ID

Then:  docker compose up -d --build
Existing logins carry over (owner / editor / contributor / member).
EOF
