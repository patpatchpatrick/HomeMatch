# Ingestion

RentCast's [API license](https://www.rentcast.io/terms-api) covers storage and display subject to its restrictions. Keep the local index private and add extraction controls before public access. Verify [billing](https://developers.rentcast.io/reference/billing-and-pricing) and remaining requests in the [dashboard](https://app.rentcast.io/app/api). Additional successful requests can incur charges.

Use the [sale endpoint](https://developers.rentcast.io/reference/sale-listings) with Active status. Filter to the requested city and state and a residential type. Skip land and commercial apartment buildings. Treat an ID as the provider's home identifier and its current sale slot. The provider's listingType is a sale subtype. Preserve source lastSeenDate separately from the import timestamp. Do not treat a missing HOA as zero.

Run `npm run ingest -- --market phoenix --dry-run` to inspect requests. The default is a dry run even without the flag. After confirming quota, use `npm run ingest -- --market phoenix --live` for one page. Substitute scottsdale for the second market. Pages default to one, capped at ten. Use `--offset 500` to resume on the next page. Retries default to zero and are bounded at two for transient failures.

Set RENTCAST_REQUEST_BUDGET to the lesser of 30 and the included quota allocated to this index. All processes sharing this database reserve attempts atomically. The fixed RENTCAST_PERIOD_START defaults to 2000-01-01 as a single non-resetting window. Change only after confirming a new billing cycle. External usage, separate deployments and deleted volumes are outside the counter. Never reset it to bypass the budget.

A page commits atomically. Later pages may fail independently. Inspect ingestion_runs before resuming. Reimports update by provider ID and never deactivate missing records. Future workers should overlap refresh windows, back off on transient failures, validate actual status before deactivation and share the same usage ledger.

## Repliers sample gallery

On 2026-12-14, the [Repliers test feed](https://help.repliers.com/en/article/understanding-test-api-keys-1bmol07/) returned 22,452 active residential sale examples, including 557 in Austin, TX. A separate Arizona query returned zero examples. This tells us only about sample coverage. Access to live MLS listings requires authorization.

The first 20 Austin records included 15 single-family homes, three duplexes, one lot and one unspecified style. All had photos (641 references, 12–40 each). Six reported pool features, 12 explicitly said none and two were unknown. A pool feature alone does not establish private access. Sixteen had room records and 12 had garage counts.

An [aggregate query](https://help.repliers.com/en/article/using-aggregates-to-determine-distinct-values-for-filters-and-parameters-c88csc/) for Austin, TX (`status=A`, `class=residential`, `type=sale`, `aggregates=photoCount,details.style`, `listings=false`) reported 541 of 557 examples with at least one photo (97.1%), including 429 with 20 or more. Sixteen had zero. Separately, 470 were single-family residences. The counts include lots and multifamily records, so the exact single-family photo rate remains unknown. These are reported counts, with only a few images tested in the local gallery. Austin remains outside the search index.

For an authorized initial download, configure `REPLIERS_API_KEY` in the ignored local `.env`, start the migrated local database and run `npm run preview:repliers -- --download` once. This reserves one attempt before fetching one page. The local pilot used all six attempts under our own fixed cap, including coverage queries. Use the saved gallery for repeat previews. [Repliers limits sample requests to one per second](https://help.repliers.com/en/article/accessing-our-sample-data-for-prototyping-purposes-14ddh9z/).

Run `npm run preview:repliers` to serve the saved `data/experiments/repliers-austin.json` at [localhost](http://127.0.0.1:3103/). The gallery reads only that sanitized snapshot and loads images from the Repliers CDN. It needs no database or API key to serve. Keep sample media out of real property records. The snapshot excludes street addresses, contacts, remarks and image bytes.

## Optional property features

The sale importer has no pool, cooling or garage facts. RentCast documents these in [property data](https://developers.rentcast.io/reference/property-data) under `features`. Keep the presence flags, types and `garageSpaces` separate. A pool flag alone cannot prove private access, and cooling alone cannot establish central AC.

On December 14, 2026, one [area request](https://developers.rentcast.io/reference/property-records) for single-family homes with 3–4 bedrooms within 0.35 miles of a cluster in Scottsdale returned 278 properties. Six matched existing sales. Two [individual lookups](https://developers.rentcast.io/reference/property-record-by-id) on the Scottsdale imagery samples matched both. The account dashboard then showed 5 of 50 requests used. Both endpoints share the sale listings quota. [Developer pricing](https://www.rentcast.io/api) listed $0.20 per additional request. Recheck before future imports.

Run `npm run enrich:features` to preview one cluster request. Pass `-- --property <local-uuid>` for one existing sale. Each invocation is dry unless explicitly authorized and run with `--live`. Both use the same reservation ledger as the sales importer. No automatic retries. The CLI writes a restricted, ignored snapshot of selected fields to `data/records/`. To replay a snapshot against new sales without API usage, run `npm run enrich:features -- --file data/records/<run-id>.json`.

Only match the external ID, street, unit, city, state and ZIP together. Preserve the record observation date separately from the sale timestamp. Owner and contact fields are discarded. Four of the eight parking types were carports despite a true garage flag. Require the Garage type, affirmative flag and sufficient spaces. Two records reported pools, six omitted the field. The index cannot verify private use.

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

Run `npm run enrich:nearby -- data/experiments/places.json`. Omitting the path updates parks only. Use the same regional bounds for refreshes. An import recomputes the categories in its extract for Phoenix and Scottsdale. The catalog stores representative points. Search uses the closest mapped feature per category within two miles, measured to park polygons or destination points and approximate centers. Refresh after adding homes or changing coordinates. Access, operating status, routing and completeness remain unknown. Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

Run `npm run enrich:views` to register the three manually reviewed [Google share URLs](ai/plans/imagery-review.md) in the original sample. Only the link and attribution are stored. No image bytes are downloaded. Other homes have an external Google Maps option. Mapillary and aerials remain in the separate experiment.

## EPA National Walkability Index

Run `npm run enrich:walkability -- --download` to save the [EPA map service](https://geodata.epa.gov/arcgis/rest/services/OA/WalkabilityIndex/MapServer/0) polygons and scores for Maricopa County. The request sends county and state identifiers only. The CLI checks the expected count, unique Census IDs and score range before replacing the ignored file. Run `npm run enrich:walkability` offline to join the snapshot to Phoenix and Scottsdale properties. Repeat after coordinates change or homes are added.

The local extract has 2,505 Census block groups. PostGIS requires a single covering polygon and a valid score. Ambiguous or absent assignments stay unknown. The local retrieval date records when we downloaded the file. The service describes 2019 Census boundaries. The [EPA methodology](https://www.epa.gov/smartgrowth/national-walkability-index-user-guide-and-methodology) dates to 2021. Intersection density, transit proximity and diversity of land uses inform the national comparison. It cannot verify sidewalks, destination access, walking times or present-day conditions on a particular street.

Successful imports now return aggregate skip reasons without retaining rejected payloads. The database stores only the total skipped count. RentCast Standard and New Construction values are normalized in property source metadata as sale subtypes. Other or absent values remain unknown. See the [Arizona enrichment pilot](ai/plans/enrichment.md) for data completeness, mapped park results, and imagery options.
