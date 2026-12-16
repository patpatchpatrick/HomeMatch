#!/usr/bin/env bash
# Run on the staging host only. Preserve the inode of Caddy's read-only bind mount.
set -euo pipefail
[[ $(hostname -s) == scapegoat-staging ]] || exit 2
cd /opt/homematch
umask 077
exec 9>route.lock
flock -n 9
host=homematch.scapegoatsports.com
proxy=sportsapp-staging-caddy-1
file=/opt/scapegoat/caddy/Caddyfile
[[ /opt/scapegoat/SportsApp/Caddyfile -ef "$file" ]]
mode=${1:---check}
case "$mode" in --check|--enable|--disable|--replace) ;; *) exit 2 ;; esac
canonical() { python3 -c 'import json,sys,hashlib; print(hashlib.sha256(json.dumps(json.load(sys.stdin),sort_keys=True).encode()).hexdigest())'; }
current=$(docker exec "$proxy" wget -qO- http://127.0.0.1:2019/config/ </dev/null | canonical)
on_disk=$(docker exec "$proxy" caddy adapt --adapter caddyfile --config /etc/caddy/Caddyfile </dev/null | canonical)
[[ "$current" == "$on_disk" ]] || { echo "Running Caddy configuration differs from disk"; exit 1; }
check_sports() {
  # Check the existing Cloudflare Origin CA site on loopback, bypassing the public edge.
  curl -kfSs --max-time 8 --resolve staging.scapegoatsports.com:443:127.0.0.1 \
    https://staging.scapegoatsports.com/api/health -o /dev/null
}
reload() {
  docker exec "$proxy" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile </dev/null
}
check_sports
candidate=$(mktemp)
trap 'rm -f "$candidate"' EXIT
before=$(sha256sum "$file")
if [[ "$mode" == --disable || "$mode" == --replace ]]; then
  python3 - "$file" "$mode" >"$candidate" <<'PY'
from pathlib import Path
import sys
current=Path(sys.argv[1]).read_bytes()
block=b"\n"+Path("homematch.caddy").read_bytes()
if current.count(block)!=1:
    raise SystemExit("HomeMatch block missing or changed. Check Caddy manually.")
replacement=b""
if sys.argv[2]=="--replace":
    replacement=b"\n"+Path("homematch.next.caddy").read_bytes()
    if not replacement.startswith(b"\nhomematch.scapegoatsports.com {\n"):
        raise SystemExit("Expected HomeMatch route")
sys.stdout.buffer.write(current.replace(block,replacement))
PY
else
  if grep -Fq "$host" "$file"; then echo "HomeMatch hostname already configured"; exit 1; fi
  docker exec "$proxy" wget -qO- --header="Host: $host" http://homematch-mcp:3100/health </dev/null | grep -q '"status":"ok"'
  { cat "$file"; echo; cat homematch.caddy; } >"$candidate"
fi
docker exec -i "$proxy" caddy validate --config - --adapter caddyfile < "$candidate"
if [[ "$mode" == --check ]]; then exit 0; fi
if [[ "$mode" == --enable ]]; then
  getent ahostsv4 "$host" >/dev/null || { echo "Awaiting DNS for $host"; exit 3; }
fi
[[ $(sha256sum "$file") == "$before" ]] || exit 1
backup="Caddyfile.$(date -u +%Y%m%dT%H%M%SZ).bak"
cp "$file" "$backup"
if ! cat "$candidate" >"$file" || ! reload || ! check_sports; then
  cat "$backup" >"$file"
  reload
  echo "Restored previous proxy configuration"
  exit 1
fi
if [[ "$mode" == --replace ]]; then mv homematch.next.caddy homematch.caddy; fi
echo "HomeMatch route change complete, ScapeGOAT health passed."
