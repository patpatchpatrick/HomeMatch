# HomeMatch interview staging

The dedicated project is `homematch-staging` in `/opt/homematch` on the SSH alias `scapegoat-staging`. Confirm `hostname -s` before writes. The web app has a 256 MiB limit and PostGIS has 512 MiB. Neither publishes ports. Only the shared Caddy proxy joins the private edge network. Only the app joins both edge and database networks.

The live endpoint is `https://homematch.scapegoatsports.com/mcp`. This is an unauthenticated interview demo. Anyone with the URL can use it. The proxy allows `/mcp`, `/health` and the public PNG at `/icon.png` and `/favicon.ico`. Only the icon accepts cross-origin image reads from arbitrary sites. The proxy bounds bodies to 64 KB. The process limits MCP to eight simultaneous responses and 90 requests per minute shared across clients. These controls limit load, but cannot prevent a determined party from copying results. Disable the route after the demo. The local search editor, ingestion tools, owner login, provider keys and tunnel configuration stay off the public app. External map links and existing indexed previews remain available. The dynamic Google viewer requires separate restricted credentials and a reviewed frame route before enabling it publicly.

## Initial setup

Build in the HomeMatch checkout with Node 24. Use `npm ci`, `npm run typecheck`, `npm test`, `npm run test:db` and `npm run build` with the isolated local test database running. Do not run a separate provider import on the server.

For a fresh deployment, create the directory and transfer the reviewed files. Keep the server's `.env` private. Never upload the development environment.

```sh
ssh scapegoat-staging 'test "$(hostname -s)" = scapegoat-staging && install -d -m 700 /opt/homematch'
scp deploy/{compose.yaml,reader.sql,homematch.caddy,route.sh,activate.sh,smoke.mjs} scapegoat-staging:/opt/homematch/
```

On the staging host, initialize the secrets only once.

```sh
cd /opt/homematch
umask 077
( set -C
  { printf 'POSTGRES_PASSWORD='; openssl rand -hex 32
    printf 'READER_PASSWORD='; openssl rand -hex 32
  } > .env
)
docker compose up -d --wait db
```

Run the following from the local checkout only against a new empty HomeMatch database. Transfer a custom archive over SSH. Include schema, migration history and the search index. Exclude the local quota and ingestion history rows.

```sh
set -eo pipefail
docker compose exec -T db pg_dump -U homematch -d homematch --no-owner --no-acl \
  --exclude-table-data=public.ingestion_runs --exclude-table-data=public.provider_api_usage -Fc |
  ssh scapegoat-staging 'test "$(hostname -s)" = scapegoat-staging && cd /opt/homematch && docker compose exec -T db pg_restore --single-transaction --exit-on-error --no-owner --no-acl -U homematch -d homematch'
```

On staging, provision the reader after the restore. For a future schema update, migrate and test a separate local copy with `npm run db:migrate` first. Back up the existing HomeMatch volume and restore the migrated snapshot into a new isolated database before switching the deployment. Keep the previous volume until rollback is no longer needed. The web process has no migration permission.

```sh
cd /opt/homematch
( set -a; . ./.env; set +a
  docker compose exec -T -e READER_PASSWORD db psql -Xq -U homematch -d homematch < reader.sql
)
docker compose exec -T db psql -U homematch -d homematch -c ANALYZE
docker compose exec -T db psql -U homematch_reader -d homematch -c 'show default_transaction_read_only' -c 'select city,count(*) from properties group by city'
```

## App release

From the checkout, build TypeScript and the widget locally. Use a narrow context for the server's image build. For an update, retain the previous container image with `docker tag homematch:staging homematch:previous` on staging before rebuilding. Check free disk first. Keep at least 4 GiB available for the shared host.

```sh
npm run build
COPYFILE_DISABLE=1 tar -czf - Dockerfile .dockerignore package.json package-lock.json \
  dist/index.js dist/db/client.js dist/db/schema dist/domain dist/mcp dist/search \
  dist/providers/street-view.js dist/widget |
  ssh scapegoat-staging 'test "$(hostname -s)" = scapegoat-staging && cd /opt/homematch && docker build --memory 512m -t homematch:staging - && docker compose up -d --wait --wait-timeout 60 app'
```

## Routing and verification

In Cloudflare, add a proxied A record named `homematch` using the origin address in the existing staging A record. Keep existing access controls for ScapeGOAT. This hostname needs to serve MCP without an interactive Access login. Caddy requests its own TLS certificate. The existing staging origin certificate only covers the staging hostname. If issuance fails, check the ACME HTTP challenge path, redirects and proxy logs. Never lower zone-wide TLS settings.

Connect Caddy once on the host and repeat the network connection if Caddy is recreated. Validate before enabling. The helper checks the running configuration against the mounted file, saves a private backup, preserves the file's inode and restores the old configuration on reload or ScapeGOAT health failure.

```sh
cd /opt/homematch
docker network connect homematch-staging_edge sportsapp-staging-caddy-1
bash route.sh --check
bash route.sh --enable
```

When DNS is pending, use this one-time job in place of `--enable`. It waits up to one hour, skips changed configurations and runs the public client after HTTPS comes up. It leaves the route installed if public validation fails after a successful reload. Inspect the journal and disable the route if needed.

```sh
systemd-run --unit=homematch-activate --collect --property=RuntimeMaxSec=4200 --working-directory=/opt/homematch /bin/bash /opt/homematch/activate.sh
journalctl -u homematch-activate --no-pager -n 25
docker compose ps
docker compose logs --tail 30 app
df -h /
free -m
```

Use [the health endpoint](https://homematch.scapegoatsports.com/health) for a browser check. A browser GET on `/mcp` returns 405 because MCP requests use POST. Verify from the local checkout with `node deploy/smoke.mjs`. It checks the public health response, allowed paths, blocked origin, hosted icon and favicon, five read-only tools, widget resources, Tempe comparisons, Austin samples and Mesa coverage. Then use the [ChatGPT rehearsal](interview-demo.md). Private TLS validation cannot confirm public DNS, browser trust or signed-in ChatGPT behavior.

## Rollback

If an activation job is waiting, stop it with `systemctl stop homematch-activate`. For an app-only rollback with a saved image, use `HOMEMATCH_TAG=previous docker compose up -d --wait --no-deps app` in `/opt/homematch`. This does not roll back schema changes.

To remove an enabled route, run `bash route.sh --disable` before disconnecting Caddy. Then use `docker network disconnect homematch-staging_edge sportsapp-staging-caddy-1` and `docker compose stop app db` in the HomeMatch directory. Retain the volume and avoid pruning the shared host. If the route block has changed, review the diff instead of overwriting unrelated proxy changes. Remove the dedicated DNS record after retiring the demo.
