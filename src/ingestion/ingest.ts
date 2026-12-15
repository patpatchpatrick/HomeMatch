import { setTimeout as delay } from "node:timers/promises";
import type { Pool } from "pg";
import { marketKey, type Market, type SaleRecord } from "../domain/property.js";
import { FeedError, type SaleProvider, type Page } from "../providers/contracts.js";
import { BudgetExceeded, reserve, type Budget } from "./budget.js";

async function savePage(
  pool: Pool,
  provider: string,
  market: Market,
  runId: string,
  page: Page<SaleRecord>,
  sample: boolean,
) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    // Serialize mapping creation across markets for this provider only.
    await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [provider]);
    // Keep a market in one dataset. A future real feed must get a separate market partition.
    const current = await db.query(
      "SELECT ingestion_status FROM market_coverage WHERE market_key=$1 FOR UPDATE",
      [marketKey(market)],
    );
    const status = current.rows[0].ingestion_status;
    if (status !== "pending" && (status === "sample") !== sample)
      throw new FeedError("Market dataset mismatch");
    let inserted = 0;
    for (const record of page.records) {
      const { home, propertyExternalId, listingExternalId } = record;
      if (marketKey(home) !== marketKey(market)) throw new Error("Unexpected market");
      const existing = await db.query(
        "SELECT property_id FROM property_sources WHERE provider=$1 AND external_id=$2",
        [provider, propertyExternalId],
      );
      const id = existing.rows[0]?.property_id;
      if (id) {
        await db.query(
          `DELETE FROM property_images i USING properties p
          WHERE i.property_id=p.id AND p.id=$1 AND i.provider='google-share'
          AND (p.latitude<>$2 OR p.longitude<>$3)`,
          [id, home.latitude, home.longitude],
        );
      }
      const property = await db.query(
        `
        INSERT INTO properties (id,formatted_address,address_line_1,address_line_2,city,state,zip_code,
          latitude,longitude,property_type,bedrooms,bathrooms,square_footage,lot_size,year_built)
        VALUES (coalesce($1::uuid,gen_random_uuid()),$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        ON CONFLICT (id) DO UPDATE SET
          formatted_address=excluded.formatted_address, address_line_1=excluded.address_line_1,
          address_line_2=excluded.address_line_2, city=excluded.city, state=excluded.state,
          zip_code=excluded.zip_code, latitude=excluded.latitude, longitude=excluded.longitude,
          property_type=excluded.property_type, bedrooms=excluded.bedrooms, bathrooms=excluded.bathrooms,
          square_footage=excluded.square_footage, lot_size=excluded.lot_size,
          features=properties.features -
            (CASE WHEN (properties.latitude,properties.longitude) IS DISTINCT FROM
            (excluded.latitude,excluded.longitude) THEN ARRAY['nearby','walkability'] ELSE ARRAY[]::text[] END) -
            (CASE WHEN (properties.address_line_1,properties.address_line_2,properties.city,properties.state,properties.zip_code)
              IS DISTINCT FROM (excluded.address_line_1,excluded.address_line_2,excluded.city,excluded.state,excluded.zip_code)
              THEN ARRAY['record'] ELSE ARRAY[]::text[] END),
          year_built=excluded.year_built, updated_at=now()
        RETURNING id`,
        [
          id,
          home.formattedAddress,
          home.addressLine1,
          home.addressLine2,
          home.city,
          home.state,
          home.zipCode,
          home.latitude,
          home.longitude,
          home.propertyType,
          home.bedrooms,
          home.bathrooms,
          home.squareFootage,
          home.lotSize,
          home.yearBuilt,
        ],
      );
      const propertyId = property.rows[0].id;
      await db.query(
        `INSERT INTO property_sources (property_id,provider,external_id,metadata)
        VALUES ($1,$2,$3,$4)
        ON CONFLICT (provider,external_id) DO UPDATE SET last_seen_at=now(),metadata=excluded.metadata`,
        [
          propertyId,
          provider,
          propertyExternalId,
          { providerLastSeen: record.providerLastSeen, saleSubtype: record.saleSubtype ?? null },
        ],
      );
      if (record.facts)
        await db.query(
          `UPDATE properties SET features=coalesce(features,'{}'::jsonb) ||
        jsonb_build_object('record',$2::jsonb || jsonb_build_object('source',$3::text,'observedAt',now())) WHERE id=$1`,
          [propertyId, record.facts, provider],
        );
      const listing = await db.query(
        `INSERT INTO listings (property_id,provider,external_listing_id,listing_type,status,price,hoa_fee,listed_at)
        VALUES ($1,$2,$3,'sale',$7,$4,$5,$6)
        ON CONFLICT (provider,listing_type,external_listing_id) DO UPDATE SET
          property_id=excluded.property_id, price=excluded.price, hoa_fee=excluded.hoa_fee,
          listed_at=excluded.listed_at, status=excluded.status,last_seen_at=now() RETURNING id`,
        [
          propertyId,
          provider,
          listingExternalId,
          record.price,
          record.hoaFee,
          record.listedAt,
          sample ? "sample" : "active",
        ],
      );
      if (record.photos) {
        const listingId = listing.rows[0].id;
        await db.query(
          "DELETE FROM property_images WHERE listing_id=$1 AND provider=$2 AND image_type='listing'",
          [listingId, provider],
        );
        await db.query(
          `INSERT INTO property_images(property_id,listing_id,provider,external_image_id,image_url,image_type,attribution,license,is_primary)
          SELECT $1,$2,$3,photo->>'externalId',photo->>'url','listing',photo->>'attribution',photo->>'license',ord=1
          FROM jsonb_array_elements($4::jsonb) WITH ORDINALITY AS t(photo,ord)`,
          [propertyId, listingId, provider, JSON.stringify(record.photos)],
        );
      }
      if (!id) inserted++;
    }
    const count = page.records.length;
    await db.query(
      `UPDATE ingestion_runs SET records_received=records_received+$2,
      records_inserted=records_inserted+$3,records_updated=records_updated+$4,
      records_skipped=records_skipped+$5 WHERE id=$1`,
      [runId, page.received, inserted, count - inserted, page.received - count],
    );
    await db.query(
      `UPDATE market_coverage SET ingestion_status=$4,
      property_count=(SELECT count(*) FROM properties WHERE city=$2 AND state=$3),
      last_successful_sync_at=now(),coverage_notes=$5
      WHERE market_key=$1`,
      [
        marketKey(market),
        market.city,
        market.state,
        sample ? "sample" : "partial",
        sample
          ? "Simulated listings for demonstration only."
          : "Partial snapshot of sale listings. Availability may change.",
      ],
    );
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

export type ImportOptions = {
  market: Market;
  pages: number;
  offset: number;
  retries: number;
  budget: Budget;
};

export async function ingest(pool: Pool, provider: SaleProvider, options: ImportOptions) {
  const { market, pages, retries, budget } = options;
  const key = marketKey(market);
  await pool.query(
    `INSERT INTO market_coverage (market_key,display_name,state,city_or_region,ingestion_status)
      VALUES ($1,$2,$3,$4,'pending') ON CONFLICT DO NOTHING`,
    [key, `${market.city}, ${market.state}`, market.state, market.city],
  );
  const {
    rows: [run],
  } = await pool.query(
    `INSERT INTO ingestion_runs (provider,market_key,status)
    VALUES ($1,$2,'running') RETURNING id`,
    [provider.id, key],
  );
  const skipped = {
    invalid: 0,
    unsupportedType: 0,
    inactive: 0,
    outsideMarket: 0,
    duplicate: 0,
    unspecified: 0,
  };
  let offset = options.offset;
  const limit = provider.capabilities.pageSize;
  try {
    for (let i = 0; i < pages; i++) {
      let page: Page<SaleRecord>;
      for (let attempt = 0; ; attempt++) {
        await reserve(pool, provider.id, budget, run.id);
        try {
          page = await provider.fetchPage({ market, offset, limit });
          break;
        } catch (error) {
          if (!(error instanceof FeedError && error.transient && attempt < retries)) throw error;
          await delay(500 * 2 ** attempt);
        }
      }
      await savePage(pool, provider.id, market, run.id, page, provider.capabilities.sample === true);
      if (page.skipped) {
        for (const key of Object.keys(page.skipped) as (keyof typeof page.skipped)[]) {
          skipped[key] += page.skipped[key];
        }
      } else {
        skipped.unspecified += page.received - page.records.length;
      }
      if (page.nextOffset === null) break;
      offset = page.nextOffset;
    }
    const result = await pool.query(
      `UPDATE ingestion_runs SET completed_at=now(),status='complete'
      WHERE id=$1 RETURNING market_key,requests_attempted,records_received,records_inserted,records_updated,records_skipped`,
      [run.id],
    );
    return { ...result.rows[0], skipReasons: skipped };
  } catch (error) {
    const summary =
      error instanceof BudgetExceeded || error instanceof FeedError ? error.message : "Ingestion failed";
    await pool.query(
      `UPDATE ingestion_runs SET status='failed',completed_at=now(),
      sanitized_error_summary=$2 WHERE id=$1`,
      [run.id, summary],
    );
    throw error;
  }
}
