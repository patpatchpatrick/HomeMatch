# Ingestion

RentCast's [API license](https://www.rentcast.io/terms-api) covers storage and display subject to its restrictions. Keep the local index private and add extraction controls before public access. Verify [billing](https://developers.rentcast.io/reference/billing-and-pricing) and remaining requests in the [dashboard](https://app.rentcast.io/app/api). Additional successful requests can incur charges.

Use the [sale endpoint](https://developers.rentcast.io/reference/sale-listings) with Active status. Filter to the requested city and state and a residential type. Skip land and commercial apartment buildings. Treat an ID as the provider's home identifier and its current sale slot. The provider's listingType is a sale subtype. Preserve source lastSeenDate separately from the import timestamp. Do not treat a missing HOA as zero.

Run `npm run ingest -- --market phoenix --dry-run` to inspect requests. The default is a dry run even without the flag. After confirming quota, use `npm run ingest -- --market phoenix --live` for one page. Substitute scottsdale for the second market. Pages default to one, capped at ten. Use `--offset 500` to resume on the next page. Retries default to zero and are bounded at two for transient failures.

Set RENTCAST_REQUEST_BUDGET to the lesser of 30 and the included quota allocated to this index. All processes sharing this database reserve attempts atomically. The fixed RENTCAST_PERIOD_START defaults to 2000-01-01 as a single non-resetting window. Change only after confirming a new billing cycle. External usage, separate deployments and deleted volumes are outside the counter. Never reset it to bypass the budget.

A page commits atomically. Later pages may fail independently. Inspect ingestion_runs before resuming. Reimports update by provider ID and never deactivate missing records. Future workers should overlap refresh windows, back off on transient failures, validate actual status before deactivation and share the same usage ledger.

## Optional property features

The sale importer has no pool, cooling or garage facts. RentCast documents these in [property data](https://developers.rentcast.io/reference/property-data) under `features`. Keep the presence flags, types and `garageSpaces` separate. A pool flag alone cannot prove private access, and cooling alone cannot establish central AC.

For a future pilot, check remaining quota and obtain approval for three [individual property lookups](https://developers.rentcast.io/reference/property-record-by-id) on the imagery samples. Verify the identifier, address and unit before joining. Measure populated, explicit negative and missing fields separately. Retain only supported facts and provenance. Discard owner and contact details. The [area endpoint](https://developers.rentcast.io/reference/property-records) can return 500 properties in a page, with no guarantee of overlap with the imported sales. No property lookups have run.

Successful imports now return aggregate skip reasons without retaining rejected payloads. The database stores only the total skipped count. RentCast Standard and New Construction values are normalized in property source metadata as sale subtypes. Other or absent values remain unknown. See the [Arizona enrichment pilot](ai/plans/enrichment.md) for data completeness, mapped park results, and imagery options.
