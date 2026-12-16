# How a HomeMatch conversation works

HomeMatch answers questions about the local index. ChatGPT handles the conversation. The same search powers the cards and the text answer.

See [searchable fields and market coverage](search-fields.md) for the exact filters, preferences and missing data across all four markets.

## Follow one request

1. **The buyer describes a home.** “Find me three bedrooms in Austin up to $650k. I'd love to be near a park.”
2. **ChatGPT creates a tool call.** The city, price and bedroom minimum are requirements. The park is a preference. ChatGPT should explain the half-mile, straight-line interpretation. A tool call could look like this.

```json
{
  "cities": [{ "city": "Austin", "state": "TX" }],
  "criteria": [
    { "field": "bedrooms", "operator": "gte", "value": 3, "importance": "required" },
    { "field": "price", "operator": "lte", "value": 650000, "importance": "required" },
    { "field": "park", "operator": "lte", "value": 0.5, "importance": "high" }
  ]
}
```

3. **HomeMatch checks the request.** `search_homes` validates the fields, resolves coverage and selects one dataset. Austin has simulated examples. Phoenix, Scottsdale and Tempe have partial snapshots of real sale listings. PostgreSQL filters hard limits, ranks preferences, then returns one page. Missing facts cannot meet a requirement.
4. **The answer travels in three parts.** The model receives short text and `structuredContent` with the interpreted criteria, sources, counts, explanations and property IDs. The widget also gets `_meta.galleries` keyed by listing ID. This keeps photo URLs out of chat context. The [MCP server guide](https://developers.openai.com/plugins/build/mcp-server) describes these channels.
5. **The widget draws the cards.** The host loads HomeMatch's React bundle and delivers the tool result. Photos load on demand. Missing photos leave a facts-first card with neighborhood context. Street View opens only after a click. Reviewed links take precedence. For other homes, the widget uses a signed, short-lived path from `_meta.streetTickets`. The [preview server](data-sources.md#optional-street-view) can check nearby imagery on demand, aim the viewer toward the home and display a satellite map when no panorama is found. External map links remain available.
6. **The buyer refines the search.** “Make the park a requirement” sends the full criteria again with `importance` set to `required` and the page reset. In the local Austin sample, 181 candidates become 143. A button uses the same tool through the [MCP Apps bridge](https://developers.openai.com/plugins/build/chatgpt-ui). The widget sends updated criteria, counts and visible IDs to hosts supporting `ui/update-model-context` for the next turn. There is no shared server-side conversation state.

## What belongs to the widget

ChatGPT writes the surrounding reply and may add its own map, follow-up questions or links. HomeMatch supplies a [widget description](https://developers.openai.com/plugins/reference) and asks for a brief summary that distinguishes the visible page from all eligible homes. These hints cannot enforce the host's wording or change how its own links behave.

- **View property details** expands facts already in the card. The host can resize the widget without starting another conversation turn.
- **Narrow search** opens the same [rule editor](../widget/src/rule-editor.tsx) as the preview. **Add filter** offers unused fields. A new filter starts as a preference. Change its priority to **Must have** to exclude homes without a confirmed match. The × removes one row. **Cancel** and **Close filters** discard the draft.
- **Apply changes** runs one read-only search from page one and sends the revised criteria and visible IDs to hosts accepting model context updates. It preserves the city, ZIP, radius, dataset, unsupported requests and untouched rules. ChatGPT can supply two bounds or targets for the same field. The editor keeps both rows and lets the buyer edit them independently.

## Comparing homes

1. **Choose two or three.** Each card has a search-wide home number and a Compare checkbox. Paging keeps selections. Clear removes them. Applying a new search or sort resets them. The widget shares selected IDs and visible order with hosts that accept context updates.
2. **Ask in chat or use the bar.** “Compare the first and third homes” refers to the latest visible order. “Home 7” uses its numbered label. Both paths call `compare_homes` with ordered `propertyIds` and the original `criteria`, including dataset, sort and preferences. ChatGPT can offer one optional comparison when a higher price buys more space or a higher fully evidenced preference score. The model chooses the wording and whether to ask.
3. **Recheck the index.** The server reruns the original filters and ranking, numbers the eligible results before selecting by ID, and rejects missing or ambiguous choices. The index can change after a refresh. There is no saved search or comparison history.
4. **Explain the differences.** The widget shows price and living area differences from the first selected home, fit, priority fields and a brief takeaway. Expand the checklist for exact requirements, misses and unknowns. The comparison sends only one available thumbnail per listing through widget metadata. Back to results restores the page or reruns the search when opened directly from chat.

## Sorting by price

For a price sort with preferences, `total` counts homes in the selected view. `priceFit.eligible` counts all homes meeting the requirements, `positive` counts those with a fit above zero, and `unverified` counts those lacking all requested preference evidence. **Show all** sends `includeAllByPrice: true` and resets the offset. The buyer can return to the shorter list. For searches without scored preferences, Best match and explicit missing-fact reviews, `priceFit` is null.

If `status` is `no_preference_matches`, the buyer still has eligible options. Explain the gap and offer all eligible homes at the same price limits. Keep unknowns separate from confirmed misses. Only suggest relaxing requirements when no home meets them.

## How we show preferences we can’t verify

Search results and comparisons capitalize the first letter of each unverified label for display. The original criteria stay unchanged for follow-ups.

For a buyer who works from home and has a dog, ChatGPT can mark a bedroom target as a proxy for office space and lot size as a proxy for yard space. Only the measurements appear under **Preferred**. Expand the gray panel to see how those measurements relate to the request. If the buyer also wants a dedicated office and a fenced yard, put those unverified features in `unsupportedPreferences`. They appear individually in the panel and carry no weight. If either is mandatory, use `unsupportedRequirements` and explain why an exact match cannot be confirmed.

The widget counts unscored requests separately from missing facts for a particular home. For example, an unknown distance to a trailhead still appears in that home's match breakdown if the buyer asked for nearby trails.

## A buyer asks for a pool

“Must have a pool” means only a reported pool qualifies. With three bedrooms and a $650k cap in Scottsdale, one of 105 eligible homes has a pool on record. A useful reply is “One home has a reported pool. I couldn't verify pool status for the other 104. Would you like to review those separately?”

Wait for the buyer. The button resubmits the suggested criteria with `operator: "unknown"` on pool alone. The `unknown_only` page excludes recorded negatives and positives, preserves all other requirements and labels homes for review. Never count those homes as confirmed pool matches.

With Best match, “I'd love a pool” keeps all eligible homes. In the Austin sample, 13 report a pool, one is unknown and 167 report no pool. With pool as the only preference, relevance puts them in that order.

For each requirement, `fieldCoverage` counts homes meeting every other requirement. For each preference it counts the entire eligible set. `unresolved` counts homes whose only blockers are missing facts. A home missing both pool and bedroom information contributes to `unresolved` but cannot appear in a pool-only review when bedrooms are required. Never add the individual field counts together.

## When a request cannot be fulfilled

| Request | Expected behavior |
| --- | --- |
| Mesa | No coverage. The result count is unknown. Offer available cities, label the Austin demo and keep the buyer's requirements. Wait for a choice. |
| Scottsdale and Mesa | Partial coverage. Show only Scottsdale results, identify the missing city and keep it in the requested criteria. |
| Phoenix and Austin | Keep real and simulated records in separate searches. Default to Phoenix, offer Austin separately. An explicit `dataset` selection wins. |
| Austin with real listings required | Report the coverage gap. Do not silently serve samples. |
| New city with an existing ZIP or radius | Ask how the geographic restriction should change. The widget withholds automatic city buttons for these searches. |
| Scottsdale, 4+ beds, up to $400k | Zero verified matches in the current snapshot. A $450k budget admits two. Allowing three bedrooms at the original price admits 24. Keep the original search until a change is selected. |
| A mandatory private pool | Report that access is unverifiable. A reported pool is insufficient. An unsupported preference is disclosed and contributes no score. |
| Database failure | Return an error. Do not report zero matches or propose relaxing a filter. |

## Where to make a change

| Change | File |
| --- | --- |
| Instructions ChatGPT reads and response formatting | [Search](../src/mcp/search.ts), [comparison](../src/mcp/compare.ts), [lookups](../src/mcp/lookups.ts) and [resources](../src/mcp/resources.ts) |
| Fields, comparisons and units | [Registry](../src/search/fields.ts) |
| Valid filters and limits | [Search contract](../src/search/schema.ts) |
| Coverage, evidence and messages | [Search service](../src/search/service.ts) |
| Comparison, follow-up suggestions and presentation | [Comparison service](../src/search/comparison.ts) and [side-by-side view](../widget/src/comparison.tsx) |
| Measured alternative searches | [Relaxation](../src/search/relaxation.ts) |
| SQL filters, scoring and pagination | [Query builder](../src/search/query-builder.ts) and [Postgres backend](../src/search/postgres.ts) |
| Communication with ChatGPT or the local preview | [Widget connection](../widget/src/connection.ts), [session](../widget/src/use-search-session.ts) and [response validation](../src/mcp/widget-envelope.ts) |
| In-widget refinements | [Narrow search](../widget/src/refinements.tsx) |
| Local preview form | [Browser-only controls](../widget/src/local-filters.tsx) |
| Results and active criteria | [Search](../widget/src/search.tsx) and [criteria summary](../widget/src/criteria-summary.tsx) |
| Widget wordmark and MCP icon | [Brand assets](../widget/assets/) and [MCP branding](../src/mcp/branding.ts) |
| Cards and neighborhood facts | [Property card](../widget/src/card.tsx), [details](../widget/src/property-details.tsx) and [fit](../widget/src/fit-evidence.tsx) |
| Display labels and score bands | [Presentation helpers](../widget/src/presentation.ts) |
| Listing photos and Street View | [Gallery](../widget/src/gallery.tsx) |
| Host links, icons and styles | [Surface](../widget/src/surface.tsx), [icons](../widget/src/icon.tsx) and [styles](../widget/src/styles.css) |

The local browser form supplies structured criteria directly. The simulated host checks message exchange. Only [testing in ChatGPT](../README.md#try-homematch-in-chatgpt) verifies how natural language is interpreted and which external resources the actual host permits.

## Host acknowledgement

Validate the returned envelope before combining it with gallery metadata on a fresh object. Queue model updates in interaction order. A rejected update leaves the cards usable and warns buyers to reference addresses until a later update succeeds. A failed tool call keeps the previous results and selection. The host decides how to use acknowledged context. Server diagnostics contain an error category and generated reference only.
