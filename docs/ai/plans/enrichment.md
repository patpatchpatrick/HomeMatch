# Arizona enrichment pilot

See the follow-up [buyer search research](search-demand.md) and [20-home street imagery review](imagery-review.md).

## Current local pilot

The [offline imports](../../data-sources.md) now support eight Scottsdale property records, three Google street previews and two regional OSM extracts. The December 14 index contains 884 park areas, 207 supermarkets, 423 cafés, 1,668 restaurants and 19 trailheads. Of 954 homes, 906 have a mapped destination within two straight-line miles. A park appears within half a mile of 507. A supermarket appears within a mile of 548. Sample boundaries differ, so missing evidence has no negative meaning. The snapshot below describes the initial sales import.

## Recommendation

Use the existing homes to test a search for three bedrooms up to $650,000 with an extra room for work and a nearby park. Keep the two preferences optional. Explain the assumptions, let the user change them and measure what the additional data actually contributes before expanding coverage.

## Initial sales snapshot on December 14, 2026

The local index has 485 Phoenix and 469 Scottsdale sale records across 52 ZIP codes. All 954 have an address, coordinates, property type, price, bedroom and bathroom counts, reported build year, listing date and provider observation time. Living area is present on 941, lot area on 924 and monthly HOA on 601. No HOA entry explicitly reports zero. There are no stored listing links, photos, amenity records, office facts, broadband measurements or interior descriptions.

The first two pages contained 1,000 records. The old pipeline retained 954 and did not preserve a breakdown of the 46 skips. Future successful imports report reason counts and retain the supported sale subtype. Wait for the next authorized refresh to fill those fields.

| Search stage | Phoenix | Scottsdale | Total |
| --- | ---: | ---: | ---: |
| At least 3 beds, up to $650k | 234 | 31 | 265 |
| Plus an extra bedroom candidate | 63 | 5 | 68 |
| Base search within 0.5 mi of a mapped park area | 143 | 22 | 165 |
| Both signals | 42 | 1 | 43 |

These are pilot counts. The extra-room heuristic ignores six multi-family results because bedroom counts may span units. The existing generic bedrooms preference still operates on raw counts. Across all price points, 14 reported years are in the future and 159 lots are smaller than the recorded living area. A larger lot may include shared land or multiple buildings. Do not promise a private yard or infer move-in readiness.

## Conversational behavior to implement

| User language | Suggested response and ranking behavior |
| --- | --- |
| “I need three bedrooms and work from home” | Keep three as the minimum. Prefer four or more within one dwelling. Show “Fourth bedroom could suit an office.” If the bedroom requirement is unknown, clarify before assuming a spare room. |
| “I need a dedicated office or gigabit fiber” | Mark the requirement unverifiable. Never substitute a bedroom or city-level broadband coverage without consent. |
| “Near a park” | Start with a disclosed 0.5 mile preference. Name the nearest mapped area, show straight-line distance and label unknown access. Allow a radius change. |
| “Must be a 10-minute walk from a public park” | Require evidence of public access, a mapped entrance and walking routes. Area proximity alone cannot establish this. |

Keep the user’s objective, measurable interpretation and confidence separate. Search should use typed inputs passed by ChatGPT. Store facts and provenance so UI copy can point to evidence. The proposed card prioritizes price, bedroom count, living area, one match reason, one unknown and the source date.

## Reproduce the park analysis

The local file is ignored by Git. Run `npm run evaluate:parks` against the current database and cached extract. For a separate checkout, obtain one regional export via [Overpass](https://overpass-turbo.eu/) using the query below and save the raw JSON as `data/experiments/parks.json`. The command also accepts an alternative file path after `--`. It runs a read-only PostGIS query and never contacts providers.

```text
[out:json][timeout:35];
way["leisure"="park"]["name"](33.25,-112.35,33.92,-111.69);
out geom;
```

Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The December 14 extract had 961 named ways. The pilot accepted 884 valid simple polygons after excluding restricted access and selected private ownership or operator tags. Anonymous parks, point features and multipolygon relations are outside this sample. PostGIS measured straight-line distance to the mapped area, including zero for a home point inside a polygon.

507 homes lie within 0.5 mile of a retained polygon. Only 25 retained shapes explicitly carry `access=yes`, and only 18 homes lie within 0.5 mile of those. The gap shows why missing tags must remain unknown. Validate candidates with [Phoenix boundaries](https://maps.phoenix.gov/gisfed/rest/services/Public/ParksOpenData/FeatureServer/10) and [Scottsdale’s park directory](https://www.scottsdaleaz.gov/parks/find-a-park). Check access points near barriers. Store geometry, source ID, access evidence, sync time and category coverage separately from property facts. Keep OSM attribution visible. Follow the [public service guidance](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html) and refresh offline.

## Imagery and physical features

1. Use licensed property-specific photos when available. [RentCast’s listing schema](https://developers.rentcast.io/reference/property-listings-schema) lists no photo field. Keep cards fully usable without images.
2. For an area preview, the [Arizona 2023 NAIP service](https://azgeo.az.gov/arcgis/rest/services/imagery_map/NAIP2023Map/MapServer) returned a usable neighborhood sample. The local example is `data/experiments/az-naip-demo.jpg`. Label the layer year and credit USDA NAIP via AZGeo. Confirm service reuse terms before serving imagery at scale. Prefer local, authorized imagery extracts for repeated use. Do not infer parcel lines or current features from aerial imagery.
3. Evaluate [Mapillary](https://help.mapillary.com/hc/en-us/articles/360010234680-Accessing-imagery-and-data-through-the-Mapillary-API) on ten homes per city after obtaining access. Track available thumbnails, age, direction, distance, creator, original URL and [license attribution](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data). Review the sample manually. Label results as nearby street views. Omit weak associations.
4. [RentCast property data](https://developers.rentcast.io/reference/property-data-schema) can include garage spaces, pool and other structural facts. Test a small authorized sample and measure overlap using exact provider IDs, field availability and cost per useful match. Preserve missing values and discard owner data. Do not assume pages of property records align with sale listing pages.
