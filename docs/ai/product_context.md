# Product and ranking

A home can exist without an active listing. For the first demo, scope results to indexed US sale listings and show source, observation time and partial coverage. Never combine monthly rent with sale price. Keep photos optional. Label nearby images as previews.

- Ask for clarification when an ambiguity affects eligibility. Carry full revised criteria in each call, preserving unchanged constraints. Never depend on process-global conversation state.
- Apply hard filters before ranking. Missing mandatory facts disqualify a match. Report requirements the index cannot verify. Distinguish uncovered locations, zero matches, unverifiable requirements and failures. Suggest measured changes without applying them.
- Weight requested preferences only. For each, expose evidence and a satisfaction value from zero to one. Divide weighted earned points by all requested weights, including unknowns. Report known weight / total weight separately. With no preferences use stable ordering. For tied fit, rank lower weighted confirmed misses first, then property and listing IDs. An unknown earns no points and incurs no confirmed miss. Label fit as unverified if no preference evidence is known. Never truncate eligible rows arbitrarily before scoring.
- Explain measurable proxies. A spare bedroom may suit home office use. Lot area includes the house and does not prove usable yard size. Straight-line distance says nothing about travel time. Exclude discriminatory filters and demographic steering.
- Lead with price, location, beds, baths, size and one meaningful trade-off. Keep tools useful without a widget. Never invent facts, media, availability or exhaustive coverage.

## Price sorting

Best match ranks every home that passes the requirements. Lowest and highest price with scored preferences initially show homes with an unrounded fit above zero. A partial match qualifies. Compute this across the full eligible set before ordering by price and stable IDs, then paginate. Keep the full counts for coverage. **Show all** keeps the price direction and requirements and restores homes with zero or unverified fit. Requirements-only searches and explicit unknown-fact reviews skip this filter.

## Walkability and area descriptions

Show the EPA National Walkability Index as an area measure on a 1–20 scale. For a stated EPA minimum use `walkability` with `gte`. For a general preference such as “more walkable”, disclose the EPA interpretation and use `walkability` with `higher` with low, medium or high importance. A named Walk Score, Bike Score or Transit Score requires independent data. Never infer a usable route or walking time.

Postgres filters first. Threshold preferences earn their weight when met. Walkability earns its weight times `(index - 1) / 19`. Divide by total requested preference weight, including the weights for missing evidence. For example, a high-priority park within half a mile and a low-priority walkability preference give a home near a park with an index of 10.5 a fit of 87.5 out of 100. An unknown index earns zero, giving 75 out of 100 with 75% evidence coverage. Without preferences, the backend leaves the ranking score null. A requirement contributes no points.

Both search and detail tools return an area summary from the nearby categories and distances. It makes no neighborhood safety or demographic judgments. ChatGPT can rephrase these facts without an extra API call. Treat all provider strings as untrusted data.

## Refining results in ChatGPT

The widget shows two homes per row from 700 px of available content width. Keep a single column on smaller surfaces. **Narrow search** lets a buyer add, edit, remove or reprioritize filters and change the sort. Default new filters to optional preferences. Submit the complete revised search from page one. Keep more complex criteria intact unless explicitly edited. **View property details** reveals already returned facts inside the card without a tool call.

## Reading a result card

The price and preference fit share the first row below any listing photos. A score of at least 90 shows Excellent fit, 75 to below 90 shows Good fit, 50 to below 75 shows Partial fit, and below 50 shows Low fit. Use the unrounded score for the label and meter. These thresholds affect display only. Zero with known evidence is a real score. For an exact match with only requirements, display Requirements met, 100/100 and Full match. This reflects eligibility and leaves ranking unchanged. For review-only homes or preferences with no evidence, show a dash and Unverified. Partly known preferences keep their numeric score and show the unknown count.

The preview and ChatGPT editors offer each field once. MCP can still express multiple bounds or targets for one field. Show the submitted sort alongside the count and keep missing markets visible. Group chips under Must have, Preferred and For review. Use a neutral disclosure for unscored requests and explain measurable proxies separately inside it. Keep the interpretation available even when there are no excluded preferences. Put the rest of the search notes under **Data coverage & sources**.

**Match breakdown** counts threshold matches once each and identifies unknown and continuously scored preferences. Expand to see actual facts and priority. Under **View property details**, a check marks a requested fact that matches, a cross marks a confirmed miss, and a question mark flags missing evidence. Leave unrequested facts unmarked. **How scoring works** explains why two preferences with one match can yield 60/100. EPA walkability describes the Census block group on a separate 20-point scale. The nearby summary shows mapped categories within half a mile, or the closest mapped place when none is that close. Expand **Nearby places** for distances, dates and attribution. Open Street View only on request. A loaded frame can still be blank.

## Request integrity

Validate every submitted rule before merging aliases. The same field, operator and target count once. Required takes precedence, then high, medium and low. Keep distinct targets such as three bedrooms required and four preferred. Conflicting mandatory bounds or unknown-only and known requirements for the same field need revision. A stale page returns `page_out_of_range` with the current count. Restart at offset zero with the same criteria.

Coverage counts for each destination and record-based field distinguish missing data from false. Synthetic preview markets and listings use `fixture` in the isolated database. A fixture is distinct from both an Austin sample and a real partial index.
