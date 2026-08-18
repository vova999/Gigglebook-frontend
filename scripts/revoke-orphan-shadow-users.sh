#!/bin/zsh
#
# Revoke the shadow Gramps users left behind by a deleted VietFam social
# account.
#
# Deleting a social account removes the `accounts` row and its `memberships`,
# but tells Gramps Web nothing: the `vf-<account>-<tree>` users it provisioned
# survive with their granted role, and any device still holding their refresh
# token keeps that access indefinitely. Gramps revokes a refresh token when —
# and only when — the underlying user is deleted, which is what this does.
#
# Targets are the orphans of account 0fbdd05f (deleted; the surviving account
# is 25f82f33 / nguyenngoctu1112@gmail.com, whose vf-25f82f33-* users must NOT
# be touched):
#
#   vf-0fbdd05f-691cb6ff   role 4 (owner)  on tree 691cb6ff
#   vf-0fbdd05f-dfa1ab0d   role 3 (editor) on tree dfa1ab0d
#
# THIS IS IRREVERSIBLE. Re-provisioning means recreating the user and its role.
#
# Usage:  zsh scripts/revoke-orphan-shadow-users.sh
# Reads GRAMPS_ADMIN_USERNAME / GRAMPS_ADMIN_PASSWORD from .env.

set -e
cd "$(dirname "$0")/.."

API="${GRAMPS_API:-http://localhost:5555}"
ORPHANS=(vf-0fbdd05f-691cb6ff vf-0fbdd05f-dfa1ab0d)

ADMIN_U=$(grep '^GRAMPS_ADMIN_USERNAME=' .env | cut -d= -f2-)
ADMIN_P=$(grep '^GRAMPS_ADMIN_PASSWORD=' .env | cut -d= -f2-)
if [ -z "$ADMIN_U" ] || [ -z "$ADMIN_P" ]; then
  echo "Could not read GRAMPS_ADMIN_USERNAME / GRAMPS_ADMIN_PASSWORD from .env" >&2
  exit 1
fi

AT=$(curl -s -X POST "$API/api/token/" -H 'Content-Type: application/json' \
  -d "{\"username\":\"$ADMIN_U\",\"password\":\"$ADMIN_P\"}" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin).get("access_token",""))' 2>/dev/null)
if [ -z "$AT" ]; then
  echo "No admin token. /api/token/ rate-limits (429) after repeated logins — wait a few minutes." >&2
  exit 1
fi

echo "=== before ==="
curl -s "$API/api/users/" -H "Authorization: Bearer $AT" | python3 -c '
import sys, json
us = json.load(sys.stdin)
print("total users:", len(us))
for u in sorted(us, key=lambda x: x["name"]):
    mark = "  <-- DELETING" if "0fbdd05f" in u["name"] else ""
    print("  %-24s role=%s tree=%s%s" % (u["name"], u["role"], (u.get("tree") or "")[:8], mark))
'

echo
for U in $ORPHANS; do
  curl -s -o /dev/null -w "DELETE $U -> %{http_code}\n" \
    -X DELETE "$API/api/users/$U/" -H "Authorization: Bearer $AT"
done

echo
echo "=== after ==="
curl -s "$API/api/users/" -H "Authorization: Bearer $AT" | python3 -c '
import sys, json
us = json.load(sys.stdin)
print("total users:", len(us))
orphans = [u["name"] for u in us if "0fbdd05f" in u["name"]]
print("orphans remaining:", orphans or "NONE - revoked")
kept = [u["name"] for u in us if "25f82f33" in u["name"]]
print("live account shadow users intact:", kept)
'
