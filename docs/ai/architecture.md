# Boundaries

See [the code tour](../code-tour.md) for the module map and a worked search. The two paths share the same database.

```text
ChatGPT / widget → MCP tools → search service → query backend → Postgres + PostGIS
                                                                    ↑
operator CLI → request budget → provider adapter → normalized page → save-page.ts
```

The domain owns property, listing and provenance types. Search owns the request schema and backend contracts. Providers own wire formats. Ingestion validates records before idempotent writes. Store provider identities separately from physical homes. Absence from a partial refresh cannot establish inactivity.

The search service resolves criteria, coverage, eligibility, ranking, explanations and pagination. Use parameterized queries and whitelisted sorts. Keep provider shapes out of this layer. Use geography points in longitude, latitude order and meters for distance calculations.

MCP handlers validate and translate. Each HTTP request is stateless. Components render structured results and forward actions over the MCP Apps bridge. Keep model-readable results small and widget resources self-contained. The widget build bundles React separately from the server.

## Local implementation

- `src/index.ts` owns lifecycle. `src/mcp/http.ts` validates loopback requests, serves liveness and connects a fresh transport per MCP POST. The diagnostic in `src/mcp/server.ts` is independent of the database. Its inline bundle comes from `widget/src/status.ts`.
- `src/db/schema/index.ts` is the Drizzle schema. The first migration installs PostGIS, the second creates the tables. Generated points keep coordinates and spatial indexes synchronized. The schema currently allows US homes, USD sales without a period and USD rentals with a monthly period. Prices may be unknown.
- Development uses a named volume. Integration tests use a disposable database created from template0 on a separate instance. The staging server uses a dedicated reader.

## Extending the index

Add a SaleProvider in src/providers that validates its feed and returns normalized pages. Keep launch options and credentials in src/ingestion/cli. Pass the adapter to ingest.ts for pagination and run tracking. Keep transactional page writes in save-page.ts. Each fetchPage performs one request. Put pagination and retry policy in the orchestrator so the database reserves every attempt. Identity is scoped by provider. A second feed may describe the same physical home until an explicit identity rule exists.

The [offline importers](../data-sources.md) merge property facts and nearby evidence into separate JSONB keys, upsert the OSM catalog by provider ID, and register reviewed Google links in property_images. Street previews load only on user action. See [the pilot index](../../src/enrichment/README.md) for experiments and operational dependencies. Search never performs enrichment requests.

## Query path

The process creates one database pool and injects a SearchService with a PostgresSearchBackend. The backend accepts validated criteria, filters exact city/state pairs, applies inclusive numeric comparisons and uses ST_DWithin for a radius. Each requested preference earns its full weight when its threshold is met. Low, medium and high contribute 1, 2 and 3. Unknowns earn zero and reduce evidence coverage. Relevance sorts by earned fit, then lower confirmed miss weight, then stable IDs. Price sorts use price and stable IDs. Only the requested page reaches Node.

For a new search field, add its public definition to `src/search/fields.ts`, a fixed SQL expression to `src/search/field-expressions.ts` and tests for present, missing and contradictory evidence. `normalize.ts` converts older calls to rules. SQL grades each rule and computes field coverage before pagination. The service explains those same grades. The preview and MCP validation share the registry.

The React results bundle uses the MCP Apps bridge in ChatGPT. The loopback browser preview adds a simple form and uses the SDK client over the same HTTP endpoint. Both displays share one results component. The separate fixture server uses tests/database.ts and a generated database on port 55433.

## Adding a market

For a new city on an existing authorized feed, check rights, quota and available fields first. Run a dry run and one small import. Compare skipped records and missing features, add regional boundaries and county identifiers in `src/domain/regions.ts`, and rerun the offline enrichment steps. The third migration adds indexes for listing media and primary Street View lookups. Coverage comes from completed imports, so chat suggestions update automatically. The local preview form has separate demo presets.

For a paid MLS feed, confirm board approval, photo display rights, attribution, caching and removal obligations. Implement a new production provider and test with redacted fixtures. Preserve the board and listing identity, map property IDs when available, and validate units, listing status, refresh timestamps and photo rights. Replace removed media promptly and reconcile explicit status changes. A missed page never establishes delisting. Add a worker when maintaining the required update interval outgrows manual imports.

Each market currently belongs to one dataset. The test preview writes the fixture status only inside an isolated database. Austin uses a separate sample status in both the listing and market rows. Ingestion refuses to change an existing market's dataset. To offer live Austin alongside samples, first partition market identity by dataset or move the demo to its own database. Changing credentials alone cannot convert the demo adapter into a licensed production integration.

For the tool and widget responsibilities, see the [ChatGPT flow](../chatgpt-flow.md).
