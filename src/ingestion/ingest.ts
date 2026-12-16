import { setTimeout as delay } from "node:timers/promises";
import type { Pool } from "pg";
import { marketKey, type Market, type SaleRecord } from "../domain/property.js";
import { FeedError, type SaleProvider, type Page } from "../providers/contracts.js";
import { BudgetExceeded, reserve, type Budget } from "./budget.js";
import { savePage } from "./save-page.js";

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
      await savePage(
        pool,
        provider.id,
        market,
        run.id,
        page,
        provider.capabilities.fixture ? "fixture" : provider.capabilities.sample ? "sample" : "active",
      );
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
