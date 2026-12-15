# What HomeMatch can search

The [local form](../widget/src/local-filters.tsx) uses fixed examples to exercise the server. ChatGPT sees the [tool contract](../src/search/contracts.ts) and can combine criteria. A buyer can require three bedrooms and prefer four. The same bedroom count supports both decisions.

The tables below describe the local December 14, 2026 import, checked December 15. Austin has 499 **simulated Repliers examples**. Scottsdale has 469 **real RentCast sale snapshots**. Each home has one indexed sale in this snapshot. The two datasets are searched separately. Counts measure our imports, not citywide inventory.

## Property and listing fields

Each count is the number of records with a usable value for that row. A recorded “no” counts as known. Missing values fail hard filters and earn no preference points.

| Field | Austin | Scottsdale | Hard requirement | Soft preference |
| --- | ---: | ---: | --- | --- |
| Location | 499 | 469 | Up to 8 city/state pairs, one ZIP, optional coordinate radius up to 200 miles | — |
| Property type | 499 | 469 | One exact type | — |
| Bedrooms | 472 | 469 | Minimum | Target minimum |
| Bathrooms | 472 | 469 | Minimum | Target minimum |
| Living area in sq ft | 499 | 468 | Minimum and maximum | Target minimum |
| Lot area in sq ft | 497 | 462 | Minimum | Target minimum |
| Year built | 499 | 469 | Earliest and latest | Target minimum |
| Sale price in USD | 499 | 469 | Minimum and maximum | Price sorting only |
| Monthly HOA in USD | 0 | 349 | Maximum | — |
| Pool status | 480 | 2 | Yes or no | — |
| Cooling status | 494 | 8 | Yes or no | — |
| Recorded parking space count | 347 | 8 | Minimum verified garage spaces | — |
| EPA area walkability | 499 | 469 | Minimum index from 1 to 20 | Prefer higher |
| Detailed feature record | 499 | 8 | Require a record | — |
| Reviewed street panorama | 0 | 2 | Require a saved preview | — |

The tool accepts Single Family, Condo, Townhouse, Manufactured and Multi-Family. Austin has 469 single-family, 27 multi-family and 3 manufactured examples. Scottsdale has 262 single-family homes, 109 condos, 94 townhouses, 2 manufactured homes and 2 multi-family homes.

Austin has 98 reported pools, 382 explicit negatives and 19 unknowns. Scottsdale has 2 reported pools and 467 unknowns. Pool access and privacy remain unverified. Four Scottsdale parking records describe carports. The garage filter requires garage type, a positive garage flag and enough spaces. A two-space minimum admits 248 Austin examples and 4 Scottsdale homes before other filters.

## Around the home

Each category supports a hard maximum distance or a weighted preference. The counts show how many homes have a mapped feature within the two-mile indexing limit. Distances are straight-line to a park outline or a destination point. Missing map evidence does not establish absence. Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

| Nearest mapped category | Austin | Scottsdale |
| --- | ---: | ---: |
| Park | 493 | 414 |
| Grocery store | 473 | 354 |
| Restaurant | 497 | 383 |
| Café | 482 | 354 |
| Trailhead | 174 | 105 |

## What else is stored

- **Listings** carry internal IDs, provider, type, status, USD price, HOA and ingestion timestamps. Scottsdale also has listing dates and provider last-seen dates for all 469 sales. Austin has neither. Those dates are informational. Neither import has listing URLs. Only sales are searchable. Rental requests are reported as unverifiable.
- **Property details** include Austin patio, heating and roof text on 499 records and room counts on 421. Field presence alone does not confirm a feature. For example, 45 patio entries say “None”. Scottsdale has 8 floor counts, 8 heating flags and 7 heating types. Heating is text in Austin and a boolean plus optional type in Scottsdale. Normalize those values before adding a shared heating filter.
- **Media** includes 14,093 listing photo references across 484 Austin examples and none in Scottsdale. Dynamic Street View can be attempted on photo-free cards. Only reviewed embeds count toward `withStreetPreview`. Listing photo availability is currently informational.

## Example tool call

The following search requires three bedrooms and a maximum price. Four bedrooms, more living space, a larger lot and park proximity affect the order.

```json
{
  "cities": [{ "city": "Scottsdale", "state": "AZ" }],
  "maxPrice": 650000,
  "minBedrooms": 3,
  "preferences": [
    { "field": "bedrooms", "target": 4, "importance": "medium" },
    { "field": "squareFootage", "target": 2000, "importance": "high" },
    { "field": "lotSize", "target": 8000, "importance": "low" }
  ],
  "nearby": [{ "category": "park", "maxMiles": 0.5, "importance": "high" }]
}
```

The local MCP client returned 31 Scottsdale matches. Changing only park importance to `required` returned 22. The corresponding Austin sample counts were 181 and 143. Requiring a pool instead of the park left 13 Austin examples and zero verified Scottsdale matches. All 31 Scottsdale candidates had unknown pool status.

The tool accepts up to six numeric preference targets, five nearby conditions and one walkability preference. Low, medium and high carry weights of 1, 2 and 3. Numeric and distance thresholds earn their full weight when met. EPA scores scale continuously. See [ranking](ai/product_context.md) for the formula. An unsupported preference such as “a pool would be nice” belongs in `unsupportedPreferences` and does not affect ranking. Never turn it into a hard requirement.
