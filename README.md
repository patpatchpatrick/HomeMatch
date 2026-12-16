# <img src="widget/assets/HomeMatch-icon.svg" width="32" alt=""> HomeMatch

**Search for US homes in ChatGPT, then compare what matters to you.**

HomeMatch keeps your budget and must-haves strict, then ranks eligible homes by your preferences. In the Tempe example below, two homes scored 100. One cost $35,100 less. The other had 279 more square feet and a closer park.

## Try HomeMatch in ChatGPT

**Hosted MCP endpoint** · `https://homematch.scapegoatsports.com/mcp`

1. In an eligible ChatGPT web workspace, open **Plugins → + → Add custom MCP server**. See [OpenAI’s connection guide](https://developers.openai.com/plugins/deploy/connect-chatgpt) for workspace requirements.
2. Name it **HomeMatch**, enter a description such as “Search indexed US homes,” choose a direct connection and paste the full HTTPS endpoint above.
3. Select **No authentication** for this read-only interview demo. Review the warning and permissions. If you agree, select **Create as a plugin** and review the five tools.
4. Install the plugin, start a new chat, type `@` and select **HomeMatch**. Try this search.

> Find homes in Tempe up to $650,000 with at least three bedrooms. I work remotely and have a dog. A park within half a mile matters more to me than having a fourth bedroom.

Open **Match breakdown**, then try these follow-ups in the same chat.

- “Make the park a must-have.”
- “Raise only my budget by $50,000.”
- “Compare the first and third homes for my priorities.”

The hosted demo needs no tunnel, developer credentials or local server. Workspace policies may restrict custom connections. Independent installation still needs confirmation. You can also [run a synthetic preview](#run-locally). The screenshots show the current local revision. Staging runs the previous build.

| Initial preference evidence | Comparison after both refinements |
| --- | --- |
| <img src="studio/assets/result.png" alt="La Jolla Drive has four bedrooms and a park 0.35 miles away. Both preferences match." width="298"> | <img src="studio/assets/comparison.png" alt="Two Tempe homes meeting the revised criteria, with price, living area and park distance compared." width="566"> |

*Actual React widget in a local MCP Apps test host, captured December 16, 2026. Partial RentCast snapshot, EPA block group index and straight-line distances from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). No listing photographs or personal chat content.*

## How it works

One TypeScript codebase has two entry points. Offline commands import and enrich homes. A read-only server handles ChatGPT and widget requests against PostgreSQL and PostGIS. Refinements spend no listing-provider quota. External media can load separately.

```mermaid
flowchart LR
  A[Listing feeds] --> B[Provider adapters] --> C[Offline imports]
  E[OSM and EPA data] --> F[Enrichment jobs]
  C --> D[(PostgreSQL + PostGIS)]
  F --> D
  G[ChatGPT + React widget] -->|MCP tools| H[MCP server]
  H --> I[Search service]
  I <-->|Filter, rank, page| D
  H -->|Results and evidence| G
```

| Follow the code | Responsibility |
| --- | --- |
| [Adapters](src/providers/contracts.ts) → [import](src/ingestion/ingest.ts) → [save page](src/ingestion/save-page.ts) | Normalize feeds, count each request attempt, retry within budget and save a page atomically. |
| [Schema](src/db/schema/index.ts) and [enrichment](src/ingestion/index-amenities.ts) | Separate the physical property from a priced offer. Provider IDs support repeat imports. Persist mapped distances and evidence. |
| [Registry](src/search/fields.ts) → [Zod](src/search/schema.ts) → [SearchService](src/search/service.ts) | Share labels, operators and units with the editor. Resolve coverage, validate criteria and explain each match. |
| [SQL expressions](src/search/field-expressions.ts) and [query builder](src/search/query-builder.ts) | Bind values, filter by location and requirements, rank the full eligible set, then page. One database avoids maintaining a second search index. |
| [MCP server](src/mcp/server.ts) → [bridge](widget/src/connection.ts) → [React results](widget/src/search.tsx) | Return concise model text and structured results. Keep galleries in widget metadata. Send the latest visible order and selected IDs back to the host. |

## How preference fit works

A requirement needs evidence. An unknown pool status cannot satisfy “must have a pool.” Preferences carry **1, 2 or 3 points** for low, medium or high priority. The score is earned points divided by possible preference points.

For the first search, a nearby park earns 3 points and a fourth bedroom earns 2. Both give 5/5 or 100. Just the park gives 3/5 or 60. Missing evidence earns zero and stays labeled unknown. A repeated target counts once. Without preferences the ranking score is null and the card reports whether requirements were met.

Ties favor fewer weighted confirmed misses, then stable IDs. Price sorts with preferences start with positive fit. **Show all** restores every eligible home. See [fields and evidence](docs/search-fields.md) and [ranking details](docs/ai/product_context.md).

## Read-only MCP tools

| Tool | What it returns |
| --- | --- |
| `search_homes` | Coverage, applied rules, a ranked page and match evidence |
| `get_home_details` | Indexed facts by property ID and optional listing ID |
| `compare_homes` | Differences and trade-offs for two or three stable IDs under the original criteria |
| `get_coverage` | Markets, counts, sync times and limitations |
| `check_connection` | A transport diagnostic independent of database readiness |

Cards expand locally. Refinements send the complete revised criteria from page one. [Follow a conversation through the code](docs/chatgpt-flow.md).

## Coverage and limits

The December 15, 2026 snapshot includes **3,223 partial RentCast sale records** in Phoenix, Scottsdale and Tempe and **499 simulated Repliers examples** in Austin. These datasets stay separate. Availability can change. An uncovered city returns a coverage explanation. An empty search can suggest measured changes for the buyer to choose.

Park distances are straight-line estimates. EPA walkability describes a Census block group. A bedroom cannot verify a dedicated office, and a reported pool cannot establish private access. See [sources, attribution and import limits](docs/data-sources.md).

## Run locally

Use Node 24 (package minimum 22.13), npm and Docker Compose. For ten disposable synthetic homes without provider credentials, run from the repository root.

```sh
npm ci
npm run preview
```

Open [the preview](http://127.0.0.1:3101). For a persistent development index, stop the preview and run the following after `npm ci`.

```sh
docker compose up -d --wait db
npm run db:migrate
npm run dev
```

Open [the local app](http://127.0.0.1:3100). A fresh database is empty. Follow [authorized imports](docs/data-sources.md) to populate it. Keep credentials in ignored environment files. See [configuration](docs/local-development.md#configuration), [example variables](.env.example), [local tunnels](docs/local-development.md#connect-a-local-server-to-chatgpt) and [isolated deployment](docs/staging.md).

## Tests

```sh
npm run typecheck
npm test
npm run build
docker compose --profile test up -d --wait test-db
npm run test:db
```

Database tests create and drop unique databases on the separate test service. Tests exercise structured criteria, HTTP and SQL with no live provider calls. [Signed-in ChatGPT rehearsal](docs/interview-demo.md) checks language interpretation separately.

## Next steps

Expand authorized feeds and reconcile identities and stale offers across sources. Evaluate ordering with buyer feedback, add route-based proximity and measure query plans and latency before introducing another service.

[Code tour](docs/code-tour.md) · [Design decisions](docs/decisions.md) · [Build journal](docs/interview.md) · [Presentation studio](studio/README.md)
