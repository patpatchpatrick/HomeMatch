# Street imagery review

December 14, 2026 · Phoenix and Scottsdale

## Decision

Keep nearby street images optional. Lead with verified property facts and a labeled location preview while seeking authorized listing photography. For a small demo, seek permission from a listing photographer or broker with rights to the exact images. Record the scope, attribution, expiry and permitted display surfaces. Match the property and unit before using any photo.

## Public Mapillary viewer pilot

The sample uses ten indexed sale listings per city, ordered by a stable hash of the provider identifier. Each check centered [Mapillary’s public viewer](https://help.mapillary.com/hc/en-us/articles/115001662325-Viewing-imagery-on-the-Mapillary-web-app-the-complete-guide) at the indexed coordinates at zoom 18 in an 820 × 700 CSS pixel viewport. This was a visual check. It does not establish a precise search radius, coverage outside the viewport or the best available image for any location.

| City | Checked | Visible sequence in viewport | Verified listing photos |
| --- | ---: | ---: | ---: |
| Phoenix | 10 | 3 | 0 |
| Scottsdale | 10 | 5 | 0 |

One capture was inspected per positive map view. Seven dated from 2016–2019. The eighth showed a residential block in 2025. Examples include [a freeway by lvl5](https://www.mapillary.com/app/?pKey=1846872958808466) and [a street scene by mycota](https://www.mapillary.com/app/?pKey=1183983937004050). The data does not justify classifying any of them as a verified exterior. An empty viewport does not establish absence of imagery.

Run `npm run review:imagery` locally and open `data/experiments/mapillary-review.html`. The command makes no external calls. The local report contains coordinate links and stays outside Git. Prior observations are hidden if the ordered sample coordinates change. Opening a link sends the location or capture ID to the selected provider. [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started) can launch a nearby panorama without a key. The viewpoint can snap to a neighboring street.

[Mapillary API](https://help.mapillary.com/hc/en-us/articles/360010234680-Accessing-imagery-and-data-through-the-Mapillary-API) access remains unverified. The unauthenticated probe returned an invalid-token error. A credentialed test requires a client token from the [developer dashboard](https://www.mapillary.com/dashboard/developers). Check age, distance, viewing direction, thumbnail availability, [attribution and licensing](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data) before adding any preview. No image files or provider credentials are in this report.

## Interactive comparison

Run `npm run preview:imagery` and open [the loopback page](http://127.0.0.1:3102/). It reads the same ordered sample once, closes the database pool and serves three examples. It makes no RentCast calls. Opening the page or switching samples contacts the image hosts and discloses the selected area. No images enter the index.

- Google Street View uses a nearby road chosen in Maps through [Share → Embed a map](https://support.google.com/maps/answer/144361?hl=en). Direct panorama links failed in the local test browser even where an embedded road panorama loaded. The displayed address may differ from the listing. Keep the provider controls and attribution intact.
- [Mapillary’s photo embed](https://help.mapillary.com/hc/en-us/articles/115001778705-How-to-embedding-a-Mapillary-capture-into-your-own-app) starts at the reviewed frame. The caption describes the initial frame. Navigating away can change the date and photographer.
- [AZGeo’s 2023 NAIP layer](https://azgeo.az.gov/arcgis/rest/services/imagery_map/NAIP2023Map/MapServer) shows a neighborhood centered on the indexed point. The center marker gives no evidence of parcel boundaries or access to a visible pool.

Google share links stay in ignored `data/experiments/google-embeds.json`. For the original snapshot, map each sample label (Scottsdale 6, Phoenix 3, Scottsdale 8) to its Google-provided iframe `src` string and restart the preview. Missing links fall back to the area map. A changed sample disables both sets of reviewed street views until rechecked. AZGeo still uses the current coordinates.

The search widget now offers three click-to-load Google panoramas and external map links. Local Chrome loaded tiles after a click. ChatGPT still requires a separate test. [OpenAI’s widget guide](https://developers.openai.com/plugins/build/chatgpt-ui) requires explicit `_meta.ui.csp.frameDomains` for nested viewers. Reserve them for essential interactions and verify in the host. Dynamic [Google Street View embeds](https://developers.google.com/maps/documentation/embed/embedding-map) require a restricted key and [billing-enabled project](https://developers.google.com/maps/documentation/embed/get-api-key). Google currently lists [no charge for Maps Embed API](https://developers.google.com/maps/documentation/embed/usage-and-billing). Never turn a panorama into a cached card thumbnail. See [Google’s use guidelines](https://about.google/brand-resource-center/products-and-services/geo-guidelines/).

## Listing photography

### Scottsdale comparison · December 14, 2026

Compared three homes that already had RentCast property records, two with nearby panoramas. A one-off check parsed public page text from web research in memory. All six address matches agreed with the local bedroom, bathroom and living area values. Each pair cited the same ARMLS listing number. No portal data or images were imported.

| Measure | Observation |
| --- | --- |
| Listing photo counts | Zero locally. The pages advertised 20–24 per home. One pair differed by four photos. Counts do not establish quality, uniqueness or reuse rights. |
| Pool evidence | The index had one reported pool and two unknowns. The listings distinguished two private pools and one community amenity. |
| Parking | One listing reported a one-car garage where the property record described a two-space carport. Preserve both claims with dates and flag the conflict before treating a garage as confirmed. |
| Price freshness | Two Redfin snapshots predated price changes reflected on Zillow and in the index. The differences were $10,000 and $75,000. These snapshots cannot establish current prices or general provider accuracy. |

For the next licensed feed test, match the home and listing first. Compare source update times for the same field and separate listing claims from public records. A pool requirement should distinguish private use from community access. Count only images with verified rights and association to the listing.

### Source permissions

- [Zillow terms](https://www.zillow.com/corporate/terms-of-use/) restrict automated collection and displaying listing images through another service.
- [Redfin terms, sections 2.3.4–2.3.5](https://www.redfin.com/about/terms-of-use) restrict reproduction and automated collection without authorization.
- [Realtor.com terms](https://www.realtor.com/terms-of-service/) require permission to scrape or reuse content.
- Copying thumbnails, screenshots or direct image links into the widget does not supply display rights. Private demo status alone supplies no such permission.
- For bulk access, review [ARMLS vendor and brokerage feeds](https://armls.com/data-feeds-vendor-info) or [Bridge data approvals](https://bridgedataoutput.com/docs/getting-access/view-app-auth). Obtain approval covering the application, photos, caching, removal and ChatGPT display before importing. Do not assume a free or immediately available feed.
