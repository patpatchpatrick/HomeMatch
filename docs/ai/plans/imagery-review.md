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

## Listing photography

- [Zillow terms](https://www.zillow.com/corporate/terms-of-use/) restrict automated collection and displaying listing images through another service.
- [Redfin terms, sections 2.3.4–2.3.5](https://www.redfin.com/about/terms-of-use) restrict reproduction and automated collection without authorization.
- [Realtor.com terms](https://www.realtor.com/terms-of-service/) require permission to scrape or reuse content.
- Copying thumbnails, screenshots or direct image links into the widget does not supply display rights. Private demo status alone supplies no such permission.
- For bulk access, review [ARMLS vendor and brokerage feeds](https://armls.com/data-feeds-vendor-info) or [Bridge data approvals](https://bridgedataoutput.com/docs/getting-access/view-app-auth). Obtain approval covering the application, photos, caching, removal and ChatGPT display before importing. Do not assume a free or immediately available feed.
