# Ingestion

RentCast's [API license](https://www.rentcast.io/terms-api) covers storage and display subject to its restrictions. Keep the database private and review extraction controls before public access. Verify [billing](https://developers.rentcast.io/reference/billing-and-pricing) and remaining requests in the [dashboard](https://app.rentcast.io/app/api). Additional successful requests can incur charges.

## Interview use and distribution

Reviewed December 16, 2026. The [RentCast API license](https://www.rentcast.io/terms-api) allows storage, display and AI integration subject to its restrictions, including safeguards against unauthorized extraction. The demo limits requests and page sizes. These controls cannot establish license compliance on their own. Confirm the account terms and protections before wider sharing. Keep raw feeds out of Git.

[Repliers test access](https://help.repliers.com/en/article/understanding-test-api-keys-1bmol07/) supplies simulated data for prototyping. Confirm external display and image rights before distributing gallery content. No MLS authorization or third-party photography license is assumed. The committed interview screenshots show factual Arizona cards without listing imagery. Preserve [OpenStreetMap attribution and ODbL information](https://www.openstreetmap.org/copyright) and identify the [EPA area measure](https://www.epa.gov/smartgrowth/smart-location-mapping). A mapped place or street preview cannot verify an address image or route.

## Sale import

Use the [sale endpoint](https://developers.rentcast.io/reference/sale-listings) with Active status. Filter to the requested city and state and a residential type. Skip land and commercial apartment buildings. Treat an ID as the provider's home identifier and its current sale slot. The provider's listingType is a sale subtype. Preserve source lastSeenDate separately from the import timestamp. Do not treat a missing HOA as zero.

Run `npm run ingest -- --market phoenix --dry-run` to inspect requests. The default is a dry run even without the flag. After confirming quota, use `npm run ingest -- --market phoenix --live` for one page. Substitute scottsdale for the second market. Pages default to one, capped at ten. Use `--offset 500` to resume on the next page. Retries default to zero and are bounded at two for transient failures.

Set RENTCAST_REQUEST_BUDGET to the lesser of 30 and the included quota allocated to this index. All processes sharing this database reserve attempts atomically. The fixed RENTCAST_PERIOD_START defaults to 2000-01-01 as a single non-resetting window. Change only after confirming a new billing cycle. External usage, separate deployments and deleted volumes are outside the counter. Never reset it to bypass the budget.

A page commits atomically. Later pages may fail independently. Inspect ingestion_runs before resuming. Reimports update by provider ID and never deactivate missing records. Future workers should overlap refresh windows, back off on transient failures, validate actual status before deactivation and share the same usage ledger.

## Arizona expansion on December 15, 2026

The first sales load covered offset 0 in Phoenix and Scottsdale. We continued each city at offsets 500 and 1,000 and fetched offset 0 in Tempe. Five calls returned 2,432 rows. We inserted 2,269 homes, refreshed 51 existing records and skipped 112 unsupported property types. The local ledger reached 10 attempts including earlier property lookups. Check the dashboard before spending more. A changing feed can shift between pages, so this remains partial coverage.

After an import, rerun the offline EPA and OpenStreetMap jobs and replay saved property snapshots. This added five more exact Scottsdale property matches without another provider call. Run `npm run db:stats` to check counts. The next unrequested offsets are 1,500 for Phoenix and Scottsdale. Tempe returned 432 rows in the first 500-row page.

## Austin sample import

The Repliers test feed is simulated. Use the sample test key only. Six paginated requests returned 557 Austin residential sale examples. We indexed 499 homes, excluded 57 unsupported styles including land, and skipped one invalid record. Of 469 single-family homes, 454 included photo references. Across all accepted types, 484 have at least one reference, 15 have none and 14,093 references were stored. The index stores URLs and attribution without copying image bytes. Reported photos may fail to load.

The adapter uses board and listing number as a provisional provider-scoped identity. A relisting can have a new ID. It retains selected address, coordinate, physical, price, room-count and feature fields. HOA frequency is unverified, so monthly HOA stays unknown. Free text, contact data and unrecognized image paths are dropped. Explicit “None” differs from missing data or “See Remarks”. Media is replaced for the same listing on refresh. A mixed search defaults to the real dataset.

With migrations applied and `REPLIERS_API_KEY` set in ignored `.env`, run `npm run ingest:austin -- --pages 6 --dry-run`. For a new authorized sample load use `npm run ingest:austin -- --pages 6 --live`. Each page contains up to 100 records. Resume at a multiple of 100 with `--offset`. Imports run manually, one at a time, with a delay between pages and no automatic retries. The local ledger already records 13 attempts under our one-time cap, including the six gallery pilot reads, a schema check and six import pages. No further calls are needed for the current snapshot. This cap belongs to HomeMatch.

### Austin enrichment

`npm run enrich:walkability -- --austin --download` requests 903 EPA block groups across Travis, Williamson and Hays counties in this snapshot. Run `npm run enrich:walkability -- --austin` to join the downloaded polygons offline. All 499 sample coordinates matched one group. These measures describe the physical area around sample coordinates.

The [park](../scripts/austin-parks.ql) and [destination](../scripts/austin-places.ql) queries are bounded regional [Overpass](https://overpass-turbo.eu/) exports. Run each once, respecting service capacity. Save the raw JSON in `data/experiments/austin-parks.json` and `data/experiments/austin-places.json`. Run `npm run enrich:nearby -- --austin` to calculate nearest features offline. This snapshot includes 658 park polygons, 160 supermarkets, 392 cafés, 1,588 restaurants and 23 trailheads. 497 sample homes have a destination within two straight-line miles. Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Regional bounds are partial. These data cannot verify routes, access or current opening status.

### Optional Street View

Three Arizona homes have manually reviewed Google share embeds. Those take precedence. The `withStreetPreview` filter refers only to these examples. Other cards can show Street View and satellite maps on demand, including homes with photos. An ordinary search sends no coordinates to Google.

1. Enable [Maps Embed API](https://developers.google.com/maps/documentation/embed/embedding-map). Set `GOOGLE_MAPS_EMBED_BROWSER_KEY` to a dedicated [browser key](https://developers.google.com/maps/documentation/embed/get-api-key) restricted to Maps Embed and the exact serving origins. This key is visible in the browser frame. Neither Google key goes in MCP responses.
2. For local testing set `HOMEMATCH_STREET_ORIGIN=http://127.0.0.1:3100`. For ChatGPT, use a separate browser-reachable HTTPS origin with no trailing slash. The Secure MCP Tunnel carries tool calls. Its endpoint does not serve these browser frames.
3. For an isolated development tunnel, forward only to `127.0.0.1:3115`. For example, run `cloudflared tunnel --url http://127.0.0.1:3115` and verify the assigned hostname resolves. Set `HOMEMATCH_STREET_PORT=3115` and `HOMEMATCH_STREET_ORIGIN` to the assigned HTTPS origin. Leave the database and port 3100 private. Restart HomeMatch and verify that the public `/mcp` and `/` routes return 404. Refresh the ChatGPT connection and run a new search. Repeat when a temporary address changes. Use a stable hostname for a demo.
4. Optionally enable [Street View Static API](https://developers.google.com/maps/documentation/streetview/usage-and-billing) and set `GOOGLE_STREET_VIEW_METADATA_KEY` to a separate server key restricted to that API and, where practical, the server’s outbound IP. Restart HomeMatch. The server calls only [metadata](https://developers.google.com/maps/documentation/streetview/metadata). [Google lists](https://developers.google.com/maps/billing-and-pricing/pricing) no usage charge for metadata or Maps Embed. Static image downloads are a separate metered product. HomeMatch never requests them.

Selecting **Explore Street View** shares the coordinates with Google. The optional HTTPS relay also handles the browser frame. Each signed path authorizes one home for two hours or until the server restarts. The dedicated listener allows only preview GETs and limits valid requests to 60 per minute across the demo. A fresh search issues new links.

When metadata is configured, a click checks for outdoor imagery at 50, 100, 150 and 250 meters, continuing only on `ZERO_RESULTS`. The first hit supplies an ephemeral panorama ID, approximate distance and initial direction toward the property coordinate. The road view may show a different home. After four misses, the viewer shows a satellite map. The preview frame signals that state to the widget. The widget checks the sending frame and origin, hides the street controls and points the external link to the map. A missing key, service failure or timeout falls back to a 150 m Embed search. A blank viewer can still return HTTP 200. Use **Try up to 250 m** or **Satellite map** and visually check the result.

## Repliers sample gallery

On 2026-12-14, the [Repliers test feed](https://help.repliers.com/en/article/understanding-test-api-keys-1bmol07/) returned 22,452 active residential sale examples, including 557 in Austin, TX. A separate Arizona query returned zero examples. This tells us only about sample coverage. Access to live MLS listings requires authorization.

The first 20 Austin records included 15 single-family homes, three duplexes, one lot and one unspecified style. All had photos (641 references, 12–40 each). Six reported pool features, 12 explicitly said none and two were unknown. A pool feature alone does not establish private access. Sixteen had room records and 12 had garage counts.

An [aggregate query](https://help.repliers.com/en/article/using-aggregates-to-determine-distinct-values-for-filters-and-parameters-c88csc/) for Austin, TX (`status=A`, `class=residential`, `type=sale`, `aggregates=photoCount,details.style`, `listings=false`) reported 541 of 557 examples with at least one photo (97.1%), including 429 with 20 or more. Sixteen had zero. Separately, 470 were single-family residences. The counts include lots and multifamily records, so the exact single-family photo rate remains unknown. These are reported counts, with only a few images tested in the local gallery. This pilot predates the [Austin sample import](#austin-sample-import).

For an authorized initial download, configure `REPLIERS_API_KEY` in the ignored local `.env`, start the migrated local database and run `npm run preview:repliers -- --download` once. This reserves one attempt before fetching one page. The gallery downloader stops at six ledger attempts. The later Austin importer uses the same ledger with its own higher ceiling. Use the saved gallery for repeat previews. [Repliers limits sample requests to one per second](https://help.repliers.com/en/article/accessing-our-sample-data-for-prototyping-purposes-14ddh9z/).

Run `npm run preview:repliers` to serve the saved `data/experiments/repliers-austin.json` at [localhost](http://127.0.0.1:3103/). The gallery reads only that sanitized snapshot and loads images from the Repliers CDN. It needs no database or API key to serve. Keep sample media out of real property records. The snapshot excludes street addresses, contacts, remarks and image bytes.

## Optional property features

The sale importer has no pool, cooling or garage facts. RentCast documents these in [property data](https://developers.rentcast.io/reference/property-data) under `features`. Keep the presence flags, types and `garageSpaces` separate. A pool flag alone cannot prove private access, and cooling alone cannot establish central AC.

On December 14, 2026, one [area request](https://developers.rentcast.io/reference/property-records) for single-family homes with 3–4 bedrooms within 0.35 miles of a cluster in Scottsdale returned 278 properties. Six matched existing sales. Two [individual lookups](https://developers.rentcast.io/reference/property-record-by-id) on the Scottsdale imagery samples matched both. The account dashboard then showed 5 of 50 requests used. Both endpoints share the sale listings quota. [Developer pricing](https://www.rentcast.io/api) listed $0.20 per additional request. Recheck before future imports.

Run `npm run enrich:features` to preview one cluster request. Pass `-- --property <local-uuid>` for one existing sale. Each invocation is dry unless explicitly authorized and run with `--live`. Both use the same reservation ledger as the sales importer. No automatic retries. The CLI writes a restricted, ignored snapshot of selected fields to `data/records/`. To replay a snapshot against new sales without API usage, run `npm run enrich:features -- --file data/records/<run-id>.json`.

Only match the external ID, street, unit, city, state and ZIP together. Preserve the record observation date separately from the sale timestamp. Owner and contact fields are discarded. The expanded snapshot has seven carports, four garages and two records with no parking type. Require the Garage type, affirmative flag and sufficient spaces. Three records reported pools and ten omitted the field. The index cannot verify private use.

## Offline neighborhood imports

Use the [park pilot query](ai/plans/enrichment.md) for `data/experiments/parks.json`. This second, smaller regional sample came from [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) in North America. Save its JSON as `data/experiments/places.json`.

```text
[out:json][timeout:85][bbox:33.35,-112.14,33.76,-111.75];
(
 nwr["amenity"="restaurant"]["name"];
 nwr["amenity"="cafe"]["name"];
 nwr["shop"="supermarket"]["name"];
 nwr["highway"="trailhead"]["name"];
);
out center;
```

Run `npm run enrich:nearby -- data/experiments/places.json`. Omitting the path updates parks only. Use the same regional bounds for refreshes. An import recomputes the categories in its extract for Phoenix, Scottsdale and Tempe when indexed. The catalog stores representative points. Search uses the closest mapped feature per category within two miles, measured to park polygons or destination points and approximate centers. Refresh after adding homes or changing coordinates. Access, operating status, routing and completeness remain unknown. Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

Run `npm run enrich:views` to register the three manually reviewed [Google share URLs](ai/plans/imagery-review.md) in the original sample. Only the link and attribution are stored. No image bytes are downloaded. Other homes have an external Google Maps option. Mapillary and aerials remain in the separate experiment.

## EPA National Walkability Index

Run `npm run enrich:walkability -- --download` to save the [EPA map service](https://geodata.epa.gov/arcgis/rest/services/OA/WalkabilityIndex/MapServer/0) polygons and scores for Maricopa County. The request sends county and state identifiers only. The CLI checks the expected count, unique Census IDs and score range before replacing the ignored file. Run `npm run enrich:walkability` offline to join the snapshot to indexed properties in Phoenix, Scottsdale and Tempe. Repeat after coordinates change or homes are added.

The local extract has 2,505 Census block groups. PostGIS requires a single covering polygon and a valid score. Ambiguous or absent assignments stay unknown. The local retrieval date records when we downloaded the file. The service describes 2019 Census boundaries. The [EPA methodology](https://www.epa.gov/smartgrowth/national-walkability-index-user-guide-and-methodology) dates to 2021. Intersection density, transit proximity and diversity of land uses inform the national comparison. It cannot verify sidewalks, destination access, walking times or present-day conditions on a particular street.

Successful imports now return aggregate skip reasons without retaining rejected payloads. The database stores only the total skipped count. RentCast Standard and New Construction values are normalized in property source metadata as sale subtypes. Other or absent values remain unknown. See the [Arizona enrichment pilot](ai/plans/enrichment.md) for data completeness, mapped park results, and imagery options.
