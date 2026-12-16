# HomeMatch interview staging

The dedicated project is `homematch-staging` in `/opt/homematch` on the SSH alias `scapegoat-staging`. Confirm `hostname -s` before writes. The web app has a 256 MiB limit and PostGIS has 512 MiB. Neither publishes ports. Only the shared Caddy proxy joins the private edge network. Only the app joins both edge and database networks.

The live endpoint is `https://homematch.scapegoatsports.com/mcp`. This is an unauthenticated interview demo. Anyone with the URL can use it. The proxy allows `/mcp`, `/health`, the public PNG at `/icon.png` and `/favicon.ico`, and GET requests under `/street/`. Only the icon accepts cross-origin image reads from arbitrary sites. The proxy bounds bodies to 64 KB. The process limits MCP to eight simultaneous responses and 90 requests per minute shared across clients. These controls limit load, but cannot prevent a determined party from copying results. Disable the route after the demo. The local editor, ingestion tools, database owner login, server API keys and tunnel configuration stay off the public app.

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

## Embedded Street View

The search widget loads the preview on demand. In demo mode the app only serves signed GETs on the configured HTTPS host. Tickets expire after two hours or a server restart. The frame route permits 60 valid requests per minute. It reads the indexed home by ID and returns a non-cacheable HTML frame. Existing reviewed embeds take priority.

1. In the Google Cloud project that owns the browser key, [enable Maps Embed API](https://console.cloud.google.com/apis/library/maps-embed-backend.googleapis.com). [Google's setup guide](https://developers.google.com/maps/documentation/embed/get-api-key) explains why selecting an API in the key settings does not activate it. Then [restrict the browser key](https://developers.google.com/maps/api-security-best-practices) to Maps Embed API only. Allow the website `https://homematch.scapegoatsports.com/*` and retain an approved local origin if needed. Anyone viewing the frame can see this browser key. Keep other credentials off this host.
2. Set only `GOOGLE_MAPS_EMBED_BROWSER_KEY` in the private staging `.env` alongside the existing database credentials. Run `docker compose up -d --no-deps --wait app`. Never copy the development environment. Without the key, other homes offer external links. The staging app has no metadata key or internet egress. Google selects the panorama in the browser. Wider search and satellite view are manual controls.
3. For an existing route, keep the active `homematch.caddy` in place, upload the revised block as `homematch.next.caddy` and run the updated `bash route.sh --replace` on the verified host. It replaces the matching HomeMatch block and checks the shared proxy. Preserve the old block for rollback.
4. Run `CHECK_STREET=1 node deploy/smoke.mjs` locally. This checks tickets, frame permissions and both HTML responses without fetching Google imagery. A successful response can still contain a Google error inside the nested frame. Check for an actual panorama and map tiles in a browser. Refresh tool discovery and run a fresh Tempe search in ChatGPT. Check **Explore Street View**, **Try up to 250 m** and **Satellite map**. Old messages may retain older widgets or expired links.
5. To disable dynamic previews, remove the browser key from the staging environment and recreate only the app. To roll back the route, stage the prior block as `homematch.next.caddy` and run `bash route.sh --replace`.

## Rollback

If an activation job is waiting, stop it with `systemctl stop homematch-activate`. For an app-only rollback with a saved image, use `HOMEMATCH_TAG=previous docker compose up -d --wait --no-deps app` in `/opt/homematch`. This does not roll back schema changes.

To remove an enabled route, run `bash route.sh --disable` before disconnecting Caddy. Then use `docker network disconnect homematch-staging_edge sportsapp-staging-caddy-1` and `docker compose stop app db` in the HomeMatch directory. Retain the volume and avoid pruning the shared host. If the route block has changed, review the diff instead of overwriting unrelated proxy changes. Remove the dedicated DNS record after retiring the demo.
