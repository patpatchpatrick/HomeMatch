# What HomeMatch can search

The [field registry](../src/search/fields.ts) defines the 19 fields, their units, valid comparisons and value types. The [shared filter editor](../widget/src/rule-editor.tsx) and [MCP contract](../src/search/contracts.ts) use it together. A buyer can require three bedrooms and prefer four. The same bedroom count supports both decisions.

The tables below describe the local December 14, 2026 import, checked December 15. Austin has 499 **simulated Repliers examples**. Scottsdale has 469 **real RentCast sale snapshots**. Each home has one indexed sale in this snapshot. The two datasets are searched separately. Counts measure our imports, not citywide inventory.

## Property and listing fields

Each count is the number of records with a usable value for that row. A recorded “no” counts as known. Missing values fail hard filters and earn no preference points.

| Field | Austin | Scottsdale | Comparisons for requirements and preferences |
| --- | ---: | ---: | --- |
| Property type | 499 | 469 | Equals |
| Bedrooms | 472 | 469 | Minimum, maximum, exact |
| Bathrooms | 472 | 469 | Minimum, maximum, exact |
| Living area in sq ft | 499 | 468 | Minimum, maximum, exact |
| Lot area in sq ft | 497 | 462 | Minimum, maximum, exact |
| Year built | 499 | 469 | Minimum, maximum, exact |
| Sale price in USD | 499 | 469 | Minimum, maximum, exact |
| Monthly HOA in USD | 0 | 349 | Minimum, maximum, exact |
| Pool status | 480 | 2 | Yes or no |
| Cooling status | 494 | 8 | Yes or no |
| Garage spaces | 347 | 4 | Minimum, maximum, exact |
| Patio | 251 | 0 | Yes or no |
| Indexed listing photos | 499 | 469 | Yes or no |
| EPA area walkability | 499 | 469 | Minimum, maximum, exact or prefer higher |

Location scopes the search to up to eight city/state pairs, one optional ZIP and an optional radius up to 200 miles. A property record or reviewed panorama can also be required for the local examples. These filters carry no weight.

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
- **Property details** include Austin patio, heating and roof text on 499 records and room counts on 421. Field presence alone does not confirm a feature. For example, 45 patio entries say “None”. A literal Patio entry confirms a patio. A porch or deck alone leaves it unknown. Scottsdale has 8 floor counts, 8 heating flags and 7 heating types. Heating is text in Austin and a boolean plus optional type in Scottsdale. Normalize those values before adding a shared heating filter.
- **Media** includes 14,093 listing photo references across 484 Austin examples and none in Scottsdale. Dynamic Street View can be attempted on photo-free cards. Only reviewed embeds count toward `withStreetPreview`. The photo rule checks for indexed listing images. Street imagery is separate.

## Example tool call

The following search requires three bedrooms and a maximum price. Four bedrooms, more living space, a larger lot and park proximity affect the order.

```json
{
  "cities": [{ "city": "Scottsdale", "state": "AZ" }],
  "criteria": [
    { "field": "price", "operator": "lte", "value": 650000, "importance": "required" },
    { "field": "bedrooms", "operator": "gte", "value": 3, "importance": "required" },
    { "field": "bedrooms", "operator": "gte", "value": 4, "importance": "medium" },
    { "field": "squareFootage", "operator": "gte", "value": 2000, "importance": "high" },
    { "field": "lotSize", "operator": "gte", "value": 8000, "importance": "low" },
    { "field": "park", "operator": "lte", "value": 0.5, "importance": "high" }
  ]
}
```

The local MCP client returned 31 Scottsdale matches. Changing only park importance to `required` returned 22. The corresponding Austin sample counts were 181 and 143. Requiring a pool instead of the park left 13 Austin examples and zero verified Scottsdale matches. All 31 Scottsdale candidates had unknown pool status.

Use up to 24 rules in total. Older named filters are translated into the same rules. Avoid sending both forms of the same condition. `eq` tests equality, `gte` means at least and `lte` means at most. The EPA `higher` preference takes no value. Set `importance` to `required` for eligibility or `low`, `medium` or `high` for 1, 2 or 3 points. See [ranking](ai/product_context.md) for the formula.

For “I'd love a pool” add `{"field":"pool","operator":"eq","value":true,"importance":"high"}`. To require a pool change only `importance`. Only offer `unknown` after explaining what is missing. The [conversation guide](chatgpt-flow.md) covers the opt-in review.
