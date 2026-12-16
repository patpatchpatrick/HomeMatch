# Offline enrichment and experiments

The command entry points in this folder run outside the read server. Reusable database jobs are in [ingestion](../ingestion). Region boundaries and county IDs live in [regions.ts](../domain/regions.ts). See [data sources](../../docs/data-sources.md) for file formats and rights.

| Purpose | Entry | Responsibility |
| --- | --- | --- |
| Import | features.ts, nearby.ts, walkability.ts | Load local evidence, then call property-records, index-amenities and walkability jobs. |
| Reviewed links | views.ts | Check the exact snapshot before attaching manually reviewed Street View links. Depends on imagery-sample.ts and shared imagery utilities. |
| Offline pilot | evaluate-parks.ts | Check spatial coverage of a park extract. |
| Imagery experiments | review-imagery.ts, preview-imagery.ts, imagery-preview.html | Compare local options using imagery-options.ts and imagery-sample.ts. |
| Simulated data experiment | preview-repliers.ts, repliers-preview.html | Separate sample viewer with its own download path. This is independent of the budgeted listing CLI. |

Keep these adjacent because the pilot and import share snapshot checks and relative asset paths. The preview commands are manual experiments. Check authorizations and quotas before enabling any network access. Automated tests require neither preview server.
