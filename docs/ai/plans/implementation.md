# Interview build plan

The demo should answer “What changes if I raise my budget by $50k?” using real indexed homes. Show the prior criteria, newly eligible homes and a specific trade-off. Aim for one credible market in one to two days.

## Day one

1. **Transport** — prove discovery, invocation and UI resource delivery locally. Test a minimal card in ChatGPT as soon as account access is available.
2. **Storage** — bootstrap isolated PostGIS with versioned Drizzle migrations. Test a fresh database, repeat migration, spatial queries and listing invariants.
3. **Ingestion** — start with a dry run for one Phoenix sale page. Confirm licensing, remaining quota and approval before any live call. Validate a redacted sample, measure field completeness and repeat an upsert before expanding. Report coverage through a read-only tool.
4. **Retrieval** — build one complete search with hard filters, evidence-aware ranking and stable pages. Check empty, unknown and uncovered cases separately.

## Day two

5. **ChatGPT** — connect search_homes and get_home_details. Keep full revised criteria in each call. Test natural-language refinements early. Verify compare_homes with two or three IDs from the same search through both chat and card selection.
6. **Presentation** — polish a responsive results card with criteria, freshness, match evidence and an unknown or trade-off. Design the text-only card first. Test small screens, dark mode and errors. Add coordinate search and counted relaxations before map tiles or enrichment.
7. **Delivery** — run relevance cases, rehearse the demo, document installation and verify HTTPS with the host. Only consider deployment after capacity review and approval.

The local Arizona snapshots and Austin sample are complete. Verify the [conversation flows](../../chatgpt-flow.md) in ChatGPT before adding Denver, Charlotte or more data sources. A partial index must always be labeled. See the [phase gates](checklist.md).
