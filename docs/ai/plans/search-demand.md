# Which requests should HomeMatch handle first?

Research snapshot · December 14, 2026

## What buyers search for

[Zillow’s 2026 search analysis](https://www.zillow.com/learn/zeitgeist-2026/) places pools first in Arizona and calls out casitas and RV garages. [Its national summary](https://www.zillow.com/news/in-a-tough-year-for-housing-americans-opened-their-doors-to-each-other/) also puts garages and yards among the ten most popular terms. These are searches on a housing platform. Use them to prioritize vocabulary and data collection. Never add a ranking preference solely because it is popular.

The [2026 US buyer survey](https://www.zillow.com/research/buyers-housing-trends-report-2026/) measures stated importance. Buyers rated budget (82%), AC (81%), private outdoor space (70%), parking or garage (69%), walkability (61%) and commute (49%) very or extremely important. These national percentages do not estimate Arizona queries. In the [2025 prospective buyer survey](https://www.zillow.com/research/prospective-buyers-consumer-housing-trends-2025/), 51% rated an extra work room highly. This supports offering the spare-room interpretation when the user has stated how many bedrooms they need.

## Product choices for Phoenix and Scottsdale

| User request | Useful interpretation | Evidence required |
| --- | --- | --- |
| Pool, casita, RV storage | Ask if a shared pool works, whether a guest space must be detached or how large the vehicle is when relevant. | Property-specific fields for each claim. A garage count cannot verify RV clearance. A fourth bedroom cannot verify a casita. |
| Work from home | If the user needs three bedrooms, optionally prefer a fourth for an office. Exclude whole-building bedroom totals from that interpretation. | A dedicated office, fiber service and sound isolation require independent evidence. Only add cafés when the user mentions them. |
| Two large dogs | Offer a park preference. Ask whether a fenced private yard is essential. | [Fencing and outdoor space](https://www.zillow.com/learn/house-hunting-with-pets/) are distinct from lot area. Check dog access separately. |
| Walkable or outdoorsy | Ask which destinations matter. Show separate distances to groceries, paths, parks or trailheads. | Straight-line proximity is useful context. Travel times require routing and usable access points. |
| Low maintenance or quiet | Clarify what drives the request. Offer a smaller lot or distance from a major road as an explicit preference. | Neither property condition nor measured noise can be inferred reliably. |
| No HOA, predictable payment | Keep verified price and available monthly dues separate. Unknown dues cannot satisfy a no-HOA requirement. | Report gaps instead of estimating fees. |

Before expanding inventory, measure how often a small authorized [property-record sample](https://developers.rentcast.io/reference/property-data-schema) supplies pool, cooling and garage fields for exact provider IDs. Count known true, known false and unavailable separately. Evaluate shared versus private pools explicitly. Keep the no-cost local park pilot as a complementary signal.

## Google search research

Use [Google Trends for Arizona](https://trends.google.com/trends/explore?date=today%205-y&geo=US-AZ&q=homes%20with%20pool,homes%20with%20casita,homes%20with%20rv%20garage,homes%20with%20no%20hoa&hl=en). Inspect [top and rising related queries](https://support.google.com/trends/answer/4355000?hl=en) for broader seeds such as “Phoenix homes for sale” and “Scottsdale homes for sale.” Keep the same geography, date range and comparison term across groups. Reject ambiguous terms that primarily return unrelated shopping or service queries.

[Trends](https://support.google.com/trends/answer/4365533?hl=en) reports relative interest on a 0–100 scale. Low volume can be suppressed. [Google Ads Keyword Planner](https://support.google.com/google-ads/answer/3022575?hl=en) provides rounded monthly estimates that include close variants. A direct Trends comparison returned HTTP 429 during this review. No Google counts or rankings were inferred.

Collect opt-in, aggregate counts of requested criteria and unsupported requirements during usability tests. Do not store raw chat prompts. Prioritize requests users repeat and measure how often the index can substantiate them.
