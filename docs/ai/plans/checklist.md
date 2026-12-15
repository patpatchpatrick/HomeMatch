# Phase gates

Check a gate only after observing the outcome. Record the command or manual scenario next to it.

- [x] 0 — npm test verified HTTP health, MCP discovery, invocation and UI resource read. Local Chrome rendered the connected state with a simulated bridge. The built process exited cleanly on SIGTERM.
- [x] 0 — User screenshots showed the Austin result widget and a sample photo in ChatGPT through the tunnel on 2026-12-15.
- [x] 1 — npm run db:migrate and npm run test:db verified fresh and repeat migrations, both GiST indexes, radius behavior, nulls, source identity and listing periods.
- [x] 2 — Phoenix and Scottsdale CLI dry runs. Fixture tests verify paged upserts, failed attempts, retries and concurrent reservations.
- [x] 2 — On 2026-12-14, verified the Developer plan and imported one RentCast sale page per city. `npm run db:stats` confirmed 485 homes in Phoenix and 469 in Scottsdale. These local snapshots cover only part of each market.
- [x] 3 — Local Chrome verified 265 homes with 3+ bedrooms at up to $650,000 across both cities (234 Phoenix, 31 Scottsdale). Raising only the budget to $700,000 returned 290 on the same snapshot.
- [x] 3 — npm run test:db verified numeric filters, preference weights, proxy explanations, partial evidence and pagination on fixtures
- [x] 4 — MCP SDK client verified search, details, coverage and a structured budget refinement
- [x] 4 — Local SDK search with 3+ beds, up to $650k and a mapped park within half a mile returned `uncovered` and a null count for Tempe alone. Scottsdale plus Tempe returned 22 matches, all in Scottsdale. The original response identified missing cities only in structured fields.
- [x] 4 — Local HTTP SDK and simulated MCP Apps host verified city suggestions, missing-city text, switched dataset, gallery and model context after paging. See [flows](../../chatgpt-flow.md).
- [ ] 4 — Verify follow-ups after a widget click in ChatGPT itself.
- [ ] 4 — Verify natural-language refinement in ChatGPT
- [x] 5 — PostGIS radius filtering tested at two distances
- [x] 5 — [Offline park pilot](enrichment.md) measured straight-line proximity against a regional OpenStreetMap sample using `npm run evaluate:parks`.
- [x] 5 — Two regional OSM imports, 906 homes with nearby places. Tested proximity requirements and weighted ranking in PostGIS. Access and routes remain unverified.
- [x] 5 — Three RentCast requests enriched eight Scottsdale sales. Replaying the 278-record snapshot updated zero rows. Tested carport exclusion, missing facts and mismatched units.
- [x] 5 — EPA block groups matched 485 Phoenix and 469 Scottsdale homes without ambiguous assignments. Offline replay made zero changes. Browser and SDK searches returned 265 homes with walkability preferred and 109 with EPA ≥ 12 plus a required park within half a mile, holding 3+ bedrooms and $650k fixed.
- [x] 6 — “Around this home” and preference fit checked locally in desktop light mode and 360px dark mode. SDK results and details agree on the area summary.
- [x] 6 — Local Chrome preview on desktop and 360px mobile with a separate fixture index
- [ ] 6 — Responsive results, details and comparison in ChatGPT
- [x] 7 — [Public Mapillary viewer pilot](imagery-review.md) across 20 homes. Checked the local comparison report on desktop and mobile.
- [x] 7 — `npm run preview:imagery` served three reviewed locations. Local Chrome loaded Google panorama tiles, attributed Mapillary frames and AZGeo aerials for each on desktop and in 360px touch emulation. ChatGPT embedding remains untested.
- [ ] 7 — Optional licensed imagery with provenance
- [x] 7 — [Repliers sample gallery](../../data-sources.md#repliers-sample-gallery) tested in local Chrome on desktop and at 360px. Verified photo navigation and filters for single-family homes (15), 3+ beds up to $650k within that group (5) and reported pool features across all types (6). Checked a subset of photos. No ChatGPT or live MLS verification.
- [x] 7 — [Scottsdale comparison](imagery-review.md) checked six public page snapshots for three homes. Gallery counts and listing facts were compared in memory. No portal feed, images or listing changes were added.
- [x] 7 — Three reviewed Google embeds in the local results widget. Chrome loaded Google panorama tiles on demand. The SDK test reads the frame policy. Actual ChatGPT rendering remains open.
- [ ] 8 — Relevance evaluation and manual demo
- [ ] Delivery — installation, deployment, rollback and measured performance notes

- [x] Local demo — SDK client and 360px Chrome reproduced 265 → 165 → 183 results for the [interview scenario](../../interview.md).
- [x] 1 — Migration 0002 applied twice locally and on a fresh test database. A local EXPLAIN ANALYZE of the Street View lookup across 499 Austin homes changed from 499 scans of the image table to index probes. Single observations of 523 ms and 2.5 ms apply only to this query.
- [x] 2 — Austin import retained 499 of 557 examples with 14,093 photo references. No new RentCast usage. Offline tests cover skipped rows, photo replacement on replay and dataset isolation.
- [x] 5 — Joined 499 Austin coordinates to EPA groups with zero ambiguous hits. Repeat import changed zero rows. Regional OSM enrichment matched 497 homes. Verified Arizona counts stayed unchanged.
- [x] 6 — Desktop and 360px Chrome navigated Austin photos, searched Tempe, switched to Scottsdale and back to Austin. HTTP SDK queries reproduced the 181 → 143 park refinement and verified two Scottsdale relaxation counts. A 390px Chrome check applied the budget suggestion, loaded a reviewed Street View on demand and reproduced the 143 park matches.
- [x] 7 — Local Chrome rendered dynamic Google panoramas in Phoenix and Austin at 50 m. At 390px a Scottsdale card showed no tiles at 50 m and loaded six after selecting 150 m. A different Scottsdale sample stayed blank even at 150 m. No Google requests preceded the click. Verified the key was absent from MCP discovery, search, details, coverage and widget HTML.
- [ ] 7 — Verify Google Cloud API and referrer restrictions in the account. Test the HTTPS Street View frame in ChatGPT.
- [x] 3, 4, 6 — Verified 19 field definitions, required and optional pools, coverage and review through local HTTP MCP and isolated Postgres tests. At 360px and 1080px Chrome reviewed 31 Scottsdale homes with unknown pool status, changed priority, switched to 181 Austin samples and required a park for 143. ChatGPT host verification remains open.
- [x] 6 — Shared results redesign. Typecheck, 38 unit and transport tests, 18 isolated database tests and build passed. Local Chrome verified the carousel, disclosures, no-photo controls, 50 m blank and 150 m visible panorama, drafts, validation and recovery controls. A simulated host rendered the MCP resource with live local search responses. Checked long labels at widths from 320 to 1130 px, both color schemes and the difference between zero, missing, partial and absent preferences.
- [ ] 6 — Recheck the two-column widget, inline details, host summary, refinements and Street View frame in a signed-in ChatGPT session.
- [x] 6 — Local Chrome showed 100/100 on all six default cards and Unverified for Scottsdale pool review and missing pool preference evidence. Checked 1280px and 390px layouts.
- [x] 6 — Verified all 414 Austin samples over HTTP MCP for Best match and both price sorts. Chrome checked unique dropdowns through 19 fields and removal, coverage and scoring disclosures, and card bounds across 16 widths from 320 to 1440 px.
- [x] 6 — Local Chrome verified Property facts markers for mandatory bedrooms, optional pool, no pool, an unknown-only review, and unrequested fields. Checked widths down to 320 px.
- [x] 4, 6 — Typecheck, build, 44 unit and transport tests, and 18 isolated database tests passed. Chrome with a simulated MCP Apps host and the live local server showed two cards at 768 px and one at 390 px. Inline details sent no tool call or chat message. One refinement brought 414 Austin samples down to 13 with a $650k cap and required pool. The host received updated context.
- [x] 4, 6 — Typecheck, build, 47 unit and transport tests, and 18 isolated database tests passed. HTTP MCP discovery returned the supplied icon for all four tools. In a simulated host, Chrome checked the wordmark in light and dark themes, widths from 320 to 1080 px, keyboard expansion and a price refinement. Six Austin examples kept identical scores and order with four unscored preferences added.
- [ ] 6 — Verify the new wordmark and criteria groups in ChatGPT. Check how the host presents tool icons and translates lifestyle requests into proxies.
