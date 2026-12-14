# Boundaries

Target flow, in dependency order:

```text
ChatGPT / widget → MCP tools → search service → query backend → Postgres + PostGIS
                                                                    ↑
operator CLI → request budget → provider adapter → normalize → repositories
```

The domain owns property, listing, provenance and criteria contracts. Providers own wire formats. Ingestion validates records before idempotent writes. Store provider identities separately from physical homes. Absence from a partial refresh cannot establish inactivity.

The search service resolves criteria, coverage, eligibility, ranking, explanations and pagination. Use parameterized queries and whitelisted sorts. Keep provider shapes out of this layer. Use geography points in longitude, latitude order and meters for distance calculations.

MCP handlers validate and translate. Each HTTP request is stateless. Components render structured results and forward actions over the MCP Apps bridge. Keep model-readable results small and widget resources self-contained. Add React and a dedicated build when the results interface needs them.

## Local implementation

- `src/index.ts` owns lifecycle. `src/mcp/http.ts` validates loopback requests, serves liveness and connects a fresh transport per MCP POST. The diagnostic in `src/mcp/server.ts` is independent of the database. Its inline bundle comes from `widget/src/status.ts`.
- `src/db/schema/index.ts` is the Drizzle schema. The first migration installs PostGIS, the second creates the tables. Generated points keep coordinates and spatial indexes synchronized. The schema currently allows US homes, USD sales without a period and USD rentals with a monthly period. Prices may be unknown.
- Development uses a named volume. Integration tests use a disposable database created from template0 on a separate instance. Application database connection settings are deliberately local until deployment review.
