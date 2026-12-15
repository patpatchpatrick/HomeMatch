#!/usr/bin/env bash
# One-shot staging cutover. Exit without reloading if DNS or staging changes.
set -euo pipefail
[[ $(hostname -s) == scapegoat-staging ]] || exit 2
cd /opt/homematch
host=homematch.scapegoatsports.com
fingerprint() {
  sha256sum /opt/scapegoat/caddy/Caddyfile /opt/scapegoat/caddy/staging-upstream.caddy \
    route.sh homematch.caddy smoke.mjs
}
initial=$(fingerprint)
echo "Waiting up to one hour for $host"
until getent ahostsv4 "$host" >/dev/null; do
  if ((SECONDS >= 3600)); then echo "DNS pending, leaving Caddy unchanged"; exit 3; fi
  sleep 30
done
[[ $(fingerprint) == "$initial" ]] || { echo "Configuration changed, stopping"; exit 1; }
bash route.sh --enable
for attempt in {1..24}; do
  if curl --max-time 8 -fs "https://$host/health" | grep -q '"status":"ok"'; then
    docker run --rm -i --memory 192m --cpus 0.5 --entrypoint node homematch:staging \
      --input-type=module < smoke.mjs
    exit 0
  fi
  sleep 10
done
echo "Public HTTPS still pending, check proxy and DNS"
exit 4
