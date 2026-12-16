# A guided tour of HomeMatch

**Start with the buyer.** Someone needs three bedrooms and would like a fourth for an office. ChatGPT captures both ideas. HomeMatch checks the data, rejects homes that fail the minimum and gives extra credit for a fourth bedroom. It cannot verify that the room works as an office.

HomeMatch is a modular monolith. One TypeScript codebase shares contracts between a private importer and a read-only search server. The importer can stop after it saves a snapshot. Search keeps working. The React widget runs inside the host.

## Where to click in GitHub

| Area | What to open | What it owns |
| --- | --- | --- |
| Startup | [index.ts](../src/index.ts) | Connect the database, inject a PostgreSQL backend into SearchService and start HTTP. |
| Domain | [property.ts](../src/domain/property.ts), [regions.ts](../src/domain/regions.ts) | Give every feed the same shape for a physical home, its listing, source IDs and nullable facts. Define supported enrichment areas. |
| Providers | [contracts.ts](../src/providers/contracts.ts), [rentcast.ts](../src/providers/rentcast.ts), [repliers.ts](../src/providers/repliers.ts) | Translate external formats into HomeMatch records. Reject invalid records and preserve missing values. |
| Ingestion | [ingest.ts](../src/ingestion/ingest.ts), [save-page.ts](../src/ingestion/save-page.ts) | Fetch pages under a budget, save them in transactions, record progress and update coverage. |
| Enrichment | [nearby.ts](../src/enrichment/nearby.ts), [walkability.ts](../src/enrichment/walkability.ts), [features.ts](../src/enrichment/features.ts) | Run separate offline jobs for local places, EPA area scores and extra property facts. |
| Storage | [schema](../src/db/schema/index.ts), [migrations](../src/db/migrations), [client.ts](../src/db/client.ts) | Store homes, offers and evidence independently. Drizzle manages the schema. The search backend uses parameterized SQL. |
| Search | [fields.ts](../src/search/fields.ts), [service.ts](../src/search/service.ts), [postgres.ts](../src/search/postgres.ts) | Define available comparisons, check market coverage, filter and rank, and explain the result. |
| MCP | [http.ts](../src/mcp/http.ts), [server.ts](../src/mcp/server.ts), [search.ts](../src/mcp/search.ts), [compare.ts](../src/mcp/compare.ts), [lookups.ts](../src/mcp/lookups.ts) | Handle HTTP, expose the connection check and register search, details, comparison and coverage. Translate results into host text, structured data and widget metadata. |
| Interface | [connection.ts](../widget/src/connection.ts), [search.tsx](../widget/src/search.tsx), [card.tsx](../widget/src/card.tsx) | Connect to the host, show results, open details and send revised criteria or comparison selections. |
| Verification | [criteria tests](../tests/criteria.test.ts), [database tests](../tests/integration/database.test.ts), [HTTP tests](../tests/integration/mcp.test.ts) | Check inputs, real database behavior and tool calls separately. |
| Recording | [Studio](../studio/README.md) | Local slides and notes. The deployed app has no dependency on Remotion. |

## Follow one bedroom count into the index

1. **Choose the feed.** The [RentCast command](../src/ingestion/cli/rentcast.ts) accepts a market. The [Repliers sample command](../src/ingestion/cli/repliers-sample.ts) only accepts the Austin sample workflow. The commands retain different page sizes, request limits and credentials. Both default to a dry run.
2. **Count an attempt before fetching a page.** [budget.ts](../src/ingestion/budget.ts) asks PostgreSQL to increment a counter for that provider and period only if room remains. With a two-attempt cap, a failed call and its retry consume both slots. A third call stops before reaching the provider. This is a local spending guard, independent of the provider’s own usage records. Searching the index consumes none of those attempts.
3. **Translate.** RentCast uses `row.bedrooms`. Repliers uses `d.numBedrooms`. Both adapters produce `home.bedrooms` or `null`. This is why providers are a useful module. The fetch format and validation can change without teaching search two spellings of bedrooms. A new licensed feed would implement `SaleProvider` and supply a command or configuration. New facts, display rights or dataset rules can require additional work.
4. **Save.** [ingest.ts](../src/ingestion/ingest.ts) controls paging, retries and run status. [save-page.ts](../src/ingestion/save-page.ts) writes a page atomically, matches existing records by provider and external ID, and separates home attributes from the price of an offer. A missing row on one page never proves a listing expired.
5. **Attach evidence.** [property-records.ts](../src/ingestion/property-records.ts) joins extra facts. [index-amenities.ts](../src/ingestion/index-amenities.ts) calculates straight-line distances to mapped amenities, including park outlines. [walkability.ts](../src/ingestion/walkability.ts) assigns the EPA block group index. These operations run separately from the listing import. A city-specific listing command has a different responsibility from the nearby-places importer.

## Follow one search back out

1. [fields.ts](../src/search/fields.ts) is a catalog of supported fields. It tells the editor and validator that bedrooms are whole numbers, a pool is a yes/no fact and park distance uses miles. The `3` in the bedroom declaration is an editor starting value. A search only gets a bedroom requirement if someone asks for one.
2. [schema.ts](../src/search/schema.ts) builds Zod checks from that catalog. [normalize.ts](../src/search/normalize.ts) converts named inputs such as `minBedrooms` and `nearby` to the same rules as the editor. `gte` means “at least”, `lte` means “at most” and `eq` means “equals”. The same field can be required at three and preferred at four.
3. [service.ts](../src/search/service.ts) checks coverage and separates simulated Austin from real Arizona snapshots. [postgres.ts](../src/search/postgres.ts) executes the SQL assembled by [query-builder.ts](../src/search/query-builder.ts). Only [server expressions](../src/search/field-expressions.ts) can represent a field. Values are bound. The database ranks across the full scope before paging. [outcomes.ts](../src/search/outcomes.ts) classifies the page and [explanations.ts](../src/search/explanations.ts) interprets the grades.
4. **Interpret evidence.** A rule can be true, false or unknown. The SQL assigns a grade of 1, 0 or NULL for a threshold. `IS DISTINCT FROM 1` counts both 0 and NULL as failing a mandatory threshold. For preferences, `coalesce(grade, 0)` gives missing evidence zero points. A known miss loses a tie against an unknown, all else equal. The separate coverage counts tell the buyer how much data is missing.
5. **Explain the order.** A nearby park is worth three points at high priority. A fourth bedroom earns two at medium. Three bedrooms near the park earn 3/5, or 60. Four near the park earn 5/5. A two-bedroom home cannot enter that ranking. [comparison.ts](../src/search/comparison.ts) compares selected homes under the same criteria. [relaxation.ts](../src/search/relaxation.ts) suggests changes without silently applying them.

## Why PostgreSQL and PostGIS?

The important questions are structured. Which offers meet a price cap? Which homes have a known bedroom count? Which fall inside a radius? PostgreSQL already holds the property, listing and source relationships. SQL handles these checks, the weighted sort and stable pagination in one place. PostGIS handles radius queries and measures nearby amenities during enrichment. A follow-up reads the same index without copying changes to another service.

A separate search engine would require another index to refresh, monitor and keep consistent. This choice avoids that cost for the current workload. It makes no performance claim against Elasticsearch. Measure representative query plans and p95 latency first. Revisit a dedicated backend for persistent latency problems after tuning or for substantial text retrieval needs. [PropertySearchBackend](../src/search/contracts.ts) is the boundary to evaluate another implementation while preserving the MCP contract.

## How does storing nearby places scale?

[Place import](../src/ingestion/index-amenities.ts) keeps one catalog row per provider and external ID, even when many homes share the same park. A temporary spatial index helps PostGIS find nearby features. Each home stores up to five summaries, one per supported category within two miles. The [search query](../src/search/field-expressions.ts) reads the saved miles. A park outside the extract may be missing.

[indexPlaces](../src/ingestion/index-amenities.ts) processes a region in one database operation. For every indexed home in its target cities, `ST_DWithin` finds candidate places within two miles. `ST_Distance` measures from the home’s coordinates to the incoming park area or destination point. SQL orders by home, category, distance and source ID, then keeps the closest mapped result per category. No match means the distance is unknown.

**Multiple providers are future work.** The current OpenStreetMap job updates repeated IDs within one provider. A second feed could represent the same place with a different ID. Keep source IDs and provenance in a mapping to a shared place ID. Prefer a verified shared identifier. Otherwise, compare nearby candidates using category, normalized name, address and overlapping geometry. Keep ambiguous pairs separate. Recompute summaries over the combined catalog so a second feed cannot overwrite nearer results from the first.

The trade-off is refresh cost and freshness. The importer currently recomputes a region and writes the selected categories back to every covered home there. At larger scale, measure refresh time and rows rewritten. If needed, process changes in batches, recomputing homes near both old and new locations of changed features and handling removals explicitly. Keep periodic regional checks to catch drift.

## What do the tests actually prove?

- **Unit and HTTP tests** — `npm test`. A pool cannot use “at least”, 2.5 bedrooms are invalid, and an unsupported field is rejected. The SDK client checks tool discovery and invocation over HTTP.
- **Database tests** — `npm run test:db` with the dedicated test service running. [The harness](../tests/database.ts) creates a new empty database, applies migrations and drops it afterward. A fake provider supplies known rows to the real import and query code. The database is real PostGIS. No listing provider calls are necessary.
- **Conversation** — [Rehearse in ChatGPT](interview-demo.md). A correct structured result cannot establish whether the host interpreted a particular sentence correctly.

The database suite searches these synthetic Scottsdale records after an import and a refresh. The buyer requires at least three bedrooms and a maximum of $650,000.

| Test home | Bedrooms | Expected result |
| --- | --- | --- |
| $605,000 | 3 | Included exactly at the bedroom minimum. |
| $630,000 | 4 | Included. |
| $690,000 | 4 | Excluded until the budget increases to $700,000. |
| $400,000 | Unknown | Excluded because the importer has no proof of three bedrooms. |

The importer also rejects a Tempe record on that Scottsdale page. A separate boundary check includes the $605,000 home at its exact price and returns zero at $604,999. Other checks swap the weights of lot size and office space, verify the winner changes before pagination, preserve comparison order, distinguish unknown pool status from a confirmed absence and prevent mixing sale prices with monthly rent. Ten concurrent attempts against a two-attempt test budget produce two reservations and eight rejections.
