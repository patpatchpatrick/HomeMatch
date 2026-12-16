# <img src="widget/assets/HomeMatch-icon.svg" width="32" alt=""> HomeMatch

Search a partial index of US homes for sale through ChatGPT or a local browser. PostgreSQL and PostGIS filter and rank the entire eligible set before pagination. Search and ranking use the local index. The widget can load third-party imagery. Each refinement reuses structured criteria without a listing API call.

For a file-by-file walkthrough, follow [one bedroom count from import to a ranked result](docs/code-tour.md).

Start with [the ChatGPT request and response walkthrough](docs/chatgpt-flow.md). See [How I built HomeMatch](docs/interview.md) for the short interview walkthrough. Use the [reviewer setup and rehearsal checklist](docs/interview-demo.md) before sharing the demo.

The optional [Content Studio](studio/README.md) walks through a Tempe search, the architecture and the ranking code. It runs locally with captured widget results, presenter notes and a separate OBS view.

## Try it locally

Use Node 24, npm and Docker Compose. No staging host or ChatGPT account is needed for browser testing.

```sh
npm ci
npm run preview
```

Open [the synthetic preview](http://127.0.0.1:3101). This starts a disposable test database with ten clearly labeled examples and a separate MCP server. Search both cities at $650,000 with three beds, then change the budget to $700,000. Expect the fixture count to increase from eight to ten. Try prioritizing an extra bedroom and select **View property details**. Stop with Ctrl+C. These records never enter the development index.

### Search the real index

```sh
docker compose up -d --wait db
npm run db:migrate
npm run coverage
npm run dev
```

Open [the local app](http://127.0.0.1:3100). A new database is empty. Run the [manual import](docs/data-sources.md) in another terminal after checking your account. The preview form and MCP widget both call `search_homes`. Run `npm run db:stats` to check field completeness and reserved attempts. A partial market snapshot cannot establish current availability.

```sh
npm run ingest -- --market phoenix --dry-run
npm run ingest -- --market scottsdale --dry-run
npm run ingest -- --market tempe --dry-run
```

To compare homes, select **Compare** on two or three cards, then choose **Compare (2)** or **Compare (3)**. You can select homes on different pages of the same search. In ChatGPT, try “Compare the first and third homes for my priorities.” Both paths use the original criteria. See the [comparison flow](docs/chatgpt-flow.md#comparing-homes).

### Explore the four markets

| Market | Local data on December 15, 2026 | Neighborhood evidence | Media |
| --- | --- | --- | --- |
| Phoenix | 1,414 RentCast sales | 1,414 EPA scores, 1,407 with mapped places | One reviewed Street View |
| Scottsdale | 1,389 RentCast sales | 1,389 EPA scores, 1,273 with mapped places | Two reviewed Street Views |
| Tempe | 420 RentCast sales | 420 EPA scores, 420 with mapped places | On-demand area previews |
| Austin | 499 simulated Repliers homes | 499 EPA scores, 497 with mapped places | 484 with photo references |

Open [Austin sample search](http://127.0.0.1:3100/#austin) or [Arizona search](http://127.0.0.1:3100/) in a fresh tab. Try **Edit search → Add criterion → Park → Must have** in Austin, **Tempe** for 206 matches at the default budget and bedroom count, **Mesa** for the coverage fallback, or Scottsdale at $400,000 with four beds for counted alternatives. The browser form is a local test harness. ChatGPT supplies these fields conversationally.

A fresh checkout requires [separate data imports](docs/data-sources.md#austin-sample-import). Search always separates real and simulated results. A property can have a reported pool without verified private access.

### Explore the area and ranking

In the [local app](http://127.0.0.1:3100/), choose **Edit search → Add criterion → EPA walkability → Prefer higher** and search. Expand **Match breakdown** for the scoring evidence and **Nearby places** for the mapped destinations under **Around this home**. Try **At least → 12 → Must have** to make the area index a hard limit. See [data sources](docs/data-sources.md) for the EPA download and offline import, and [ranking](docs/ai/product_context.md) for how scores work.

Choose **Scottsdale · pool required**. Review homes missing pool information or open **Edit search**, change the pool priority to **Strong preference** and search again. Compare with Austin to see how the same [search rules](docs/search-fields.md) behave with more evidence.

### Compare neighborhood imagery

In the enriched local app, choose **Scottsdale property records** to page through the 13 matched homes, or **Street View examples** and then **Explore Street View** to load one Google panorama. These presets run separate searches. Selecting a Google view shares that area with Google. The [offline imports](docs/data-sources.md) require local data files outside Git.

With a local Arizona index, run `npm run preview:imagery` and open [the comparison](http://127.0.0.1:3102/). It loads third-party content for the selected location. The [imagery review](docs/ai/plans/imagery-review.md) describes which views require the original sample and local share links. This experiment runs separately from search and ChatGPT.

### Original gallery experiment

Run `npm run preview:repliers` with the [local Repliers snapshot](docs/data-sources.md#repliers-sample-gallery) and open the [Austin gallery](http://127.0.0.1:3103/). It shows simulated listings and loads photos from Repliers on demand. The gallery runs separately from Arizona search and ChatGPT.

### MCP client

The server exposes five read-only tools. Use `get_coverage` to check current cities and freshness, `search_homes` to search, `get_home_details` with returned IDs, `compare_homes` for two or three homes from one search and `check_connection` to test transport. Try this search after importing data.

```json
{
  "cities": [{"city":"Phoenix","state":"AZ"},{"city":"Scottsdale","state":"AZ"}],
  "criteria": [
    {"field":"price","operator":"lte","value":650000,"importance":"required"},
    {"field":"bedrooms","operator":"gte","value":3,"importance":"required"},
    {"field":"bedrooms","operator":"gte","value":4,"importance":"high","proxyFor":"office space"}
  ]
}
```

Check `curl http://127.0.0.1:3100/health` for liveness. For MCP Inspector, run `npx @modelcontextprotocol/inspector@latest`, select Streamable HTTP and connect through the Inspector proxy to `http://127.0.0.1:3100/mcp`. List tools and call `check_connection` with `{}`. It should return `connected: true`. The app listens on loopback and accepts only local Host and Origin headers. Restart dev after editing the widget to rebuild its bundle.

```sh
npm run typecheck
npm test
npm run build
npm start
```

Stop the dev server before starting the compiled version. The test suite starts its own HTTP listener and uses the official MCP client.

## Local database

From the project root after `npm ci`, run the following commands. The PostGIS image uses AMD64 emulation on Apple Silicon.

```sh
docker compose up -d --wait db
npm run db:migrate
docker compose --profile test up -d --wait test-db
npm run test:db
docker compose --profile test stop test-db
```

The development database uses `127.0.0.1:55432` and the persistent `homematch_pgdata` volume. Tests create and drop a unique database on a separate temporary instance at `127.0.0.1:55433`. Use `docker compose --profile test down` to stop both while preserving development data.

Migrations enable PostGIS and install the eight application tables. After changing the schema, run `npm run db:generate`, review the SQL, then rerun migrations and tests. Drizzle Kit can quote the entire custom geography type. Verify that any new spatial column uses unquoted `geography(Point,4326)`.

### Configuration

Defaults work without a file. For overrides, copy `.env.example` to `.env` only if absent. Keep it private. These loopback defaults are for local development only.

| Variable | Purpose |
| --- | --- |
| PORT | Local MCP and liveness port, default 3100 |
| POSTGRES_PASSWORD | Local development database password. Set before first startup. Changing the file alone does not update an existing volume. |
| RENTCAST_API_KEY | Used only by the ingestion CLI. Leave empty for local tests. |
| RENTCAST_REQUEST_BUDGET | Persistent cap, 30 attempts by default. Lower after checking remaining account quota. |
| RENTCAST_PERIOD_START | Fixed ledger window. Change only after confirming a new provider billing period. |
| RENTCAST_LIVE_SEARCH_ENABLED | Reserved and false. No provider requests through MCP. |
| REPLIERS_API_KEY | Test key for Austin sample imports. Never supply a production key here. |
| GOOGLE_MAPS_EMBED_BROWSER_KEY | Optional public browser key restricted to Maps Embed API and the serving website. |
| HOMEMATCH_STREET_ORIGIN | HTTPS origin for the preview frames, or http://127.0.0.1:3100 for local testing. Omit the trailing slash. |
| HOMEMATCH_STREET_PORT | Optional loopback port for an isolated HTTPS tunnel, e.g. 3115. See [Street View setup](docs/data-sources.md#optional-street-view). |
| GOOGLE_STREET_VIEW_METADATA_KEY | Optional server key restricted to Street View Static API. HomeMatch calls only the free metadata endpoint to locate panoramas. |

## Staging

Use the [Hetzner runbook](docs/staging.md) for the isolated deployment, database restore, Caddy routing, HTTPS checks and rollback. Run `node deploy/smoke.mjs` from this checkout once DNS and TLS are ready. For the public demo use the [reviewer steps](docs/interview-demo.md) with a direct HTTPS connection.

## Verify in ChatGPT

This step requires an eligible workspace, tunnel permissions and account interaction. Follow the [Secure MCP Tunnel guide](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) to create a tunnel associated with the target workspace. Install [tunnel-client](https://github.com/openai/tunnel-client/releases/latest). Keep the dev server running. In a separate shell outside the repo, provide the tunnel runtime key as `CONTROL_PLANE_API_KEY` and set `TUNNEL_ID` to the assigned ID.

```sh
tunnel-client init --sample sample_mcp_remote_no_auth --profile homematch \
  --tunnel-id "$TUNNEL_ID" --mcp-server-url http://127.0.0.1:3100/mcp
tunnel-client doctor --profile homematch --explain
tunnel-client run --profile homematch
```

1. Open ChatGPT Plugins and select **+ → Add custom MCP server**. Enter HomeMatch and a short description.
2. Under **Connection**, select **Tunnel**, select the matching tunnel and choose no authentication for this local diagnostic. Review the warning, then select **Create as a plugin**.
3. Confirm the five read-only tools appear. Install the plugin and select it with `@` in a new chat.
4. Ask “Check the HomeMatch connection.” Verify the rendered card says “Connected” and then search for three bedrooms in Phoenix. Verify the displayed count against the local preview using the same budget. Record this separately from the automated client test.

5. Ask for Austin sample homes up to $650k with three bedrooms. Check the sample label, navigate a gallery and require a park within half a mile. Then try Mesa, choose Scottsdale and ask for a budget change. Verify that ChatGPT retains the active city and unchanged criteria. Test photos, map links and optional frames separately.

After changing tools or widgets, restart the server, select **Refresh** on the HomeMatch connection in ChatGPT Plugins and start a new chat. For a quick check, ask for three or more bedrooms in Austin with a pool and groceries within a mile as preferences. Open **View property details** inside a card. It should expand immediately. Choose **Narrow search → Add filter → Price**, set **At most** to 650000 and choose **Must have**. Change Pool to **Must have** and select **Apply changes**. Check that the grocery preference stays in place. Ask which of the first two is closer to groceries to test whether the host retained the new order.

See [OpenAI connection instructions](https://developers.openai.com/plugins/deploy/connect-chatgpt) and the [MCP Apps quickstart](https://developers.openai.com/plugins/build/app-quickstart). Do not expose this development server directly to the public internet.

## Project guide

The [widget wordmark](widget/assets/HomeMatch-logo.svg) follows the host theme. The [PNG wordmark](widget/assets/HomeMatch-logo.png) is available for presentations on dark backgrounds. Staging advertises the [hosted icon](https://homematch.scapegoatsports.com/icon.png) in server, tool and resource metadata. Local discovery and the widget HTML embed the same [64×64 PNG](widget/assets/HomeMatch-icon.png) exported from the [square SVG](widget/assets/HomeMatch-icon.svg). When changing the mark, update both files, rebuild, restart and refresh the connection in ChatGPT. Check the icon in a fresh @mention separately from the wordmark in the results.

[Architecture](docs/ai/architecture.md) · [Decisions](docs/decisions.md) · [Implementation plan](docs/ai/plans/implementation.md) · [Phase checklist](docs/ai/plans/checklist.md) · [Engineering guides](docs/ai/README.md)
