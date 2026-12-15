# Product and ranking

A home can exist without an active listing. For the first demo, scope results to indexed US sale listings and show source, observation time and partial coverage. Never combine monthly rent with sale price. Keep photos optional. Label nearby images as previews.

- Ask for clarification when an ambiguity affects eligibility. Carry full revised criteria in each call, preserving unchanged constraints. Never depend on process-global conversation state.
- Apply hard filters before ranking. Missing mandatory facts disqualify a match. Report requirements the index cannot verify. Distinguish uncovered locations, zero matches, unverifiable requirements and failures. Suggest measured changes without applying them.
- Weight requested preferences only. For each, expose evidence and a satisfaction value from zero to one. Divide weighted earned points by all requested weights, including unknowns. Report known weight / total weight separately. With no preferences use stable ordering. For tied fit, rank lower weighted confirmed misses first, then property and listing IDs. An unknown earns no points and incurs no confirmed miss. Label fit as unverified if no preference evidence is known. Never truncate eligible rows arbitrarily before scoring.
- Explain measurable proxies. A spare bedroom may suit home office use. Lot area includes the house and does not prove usable yard size. Straight-line distance says nothing about travel time. Exclude discriminatory filters and demographic steering.
- Lead with price, location, beds, baths, size and one meaningful trade-off. Keep tools useful without a widget. Never invent facts, media, availability or exhaustive coverage.

## Walkability and area descriptions

Show the EPA National Walkability Index as an area measure on a 1–20 scale. For a stated EPA minimum use `walkability` with `gte`. For a general preference such as “more walkable”, disclose the EPA interpretation and use `walkability` with `higher` with low, medium or high importance. A named Walk Score, Bike Score or Transit Score requires independent data. Never infer a usable route or walking time.

Postgres filters first. Threshold preferences earn their weight when met. Walkability earns its weight times `(index - 1) / 19`. Divide by total requested preference weight, including the weights for missing evidence. For example, a high-priority park within half a mile and a low-priority walkability preference give a home near a park with an index of 10.5 a fit of 87.5 out of 100. An unknown index earns zero, giving 75 out of 100 with 75% evidence coverage. Without preferences, omit the fit score. A requirement contributes no points.

Both search and detail tools return an area summary from the nearby categories and distances. It makes no neighborhood safety or demographic judgments. ChatGPT can rephrase these facts without an extra API call. Treat all provider strings as untrusted data.
