import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, expect, test } from "vitest";
import { applyMigrations } from "../../src/db/client.js";

import { ingest } from "../../src/ingestion/ingest.js";
import { reserve, BudgetExceeded } from "../../src/ingestion/budget.js";
import type { SaleProvider } from "../../src/providers/contracts.js";
import { normalizePage } from "../../src/providers/rentcast.js";

// Never read application credentials or DATABASE_URL in the integration suite.
const settings = {
  host: "127.0.0.1", port: 55433, user: "homematch_test",
  password: "homematch_test_local", connectionTimeoutMillis: 4000,
};
const database = "homematch_test_" + randomUUID().replaceAll("-", "");
const admin = new pg.Client({ ...settings, database: "homematch_test" });
const db = new pg.Client({ ...settings, database });
const pool = new pg.Pool({ ...settings, database });
let created = false;

beforeAll(async () => {
  await admin.connect();
  await admin.query(`CREATE DATABASE ${database} TEMPLATE template0`);
  created = true;
  await db.connect();
  await applyMigrations(db);
  await applyMigrations(db);
}, 30_000);

afterAll(async () => {
  try {
    await pool.end();
    await db.end();
    if (created) await admin.query(`DROP DATABASE ${database}`);
  } finally {
    await admin.end();
  }
});

test("migrations run twice on an empty database and install both GiST indexes", async () => {
  const migrations = await db.query("SELECT id FROM drizzle.__drizzle_migrations");
  expect(migrations.rowCount).toBe(2);
  const indexes = await db.query(`
    SELECT indexname FROM pg_indexes WHERE schemaname = 'public'
    AND tablename IN ('properties', 'amenities') AND indexdef LIKE '%USING gist%'
    ORDER BY indexname`);
  expect(indexes.rows.map(row => row.indexname)).toEqual(["amenities_point", "properties_point"]);
});

async function insertFixture() {
  const result = await db.query(`
    INSERT INTO properties (formatted_address, address_line_1, city, state, zip_code,
                            latitude, longitude, property_type)
    VALUES ('Fixture', 'Fixture', 'Phoenix', 'AZ', '85001', 33.45, -112.07, 'fixture')
    RETURNING id, bedrooms, bathrooms, features`);
  return result.rows[0];
}

test("keeps unknowns null and recomputes geography when coordinates change", async () => {
  const property = await insertFixture();
  expect(property).toMatchObject({ bedrooms: null, bathrooms: null, features: null });
  await db.query(`INSERT INTO amenities (provider, external_id, category, latitude, longitude, last_synced_at)
                  VALUES ('fixture', '1', 'park', 33.451, -112.07, now())`);
  const distance = async () => (await db.query(`
    SELECT ST_DWithin(p.point, a.point, 120) AS nearby
    FROM properties p CROSS JOIN amenities a WHERE p.id = $1`, [property.id])).rows[0].nearby;
  expect(await distance()).toBe(true);
  await db.query("UPDATE properties SET latitude = 33.46 WHERE id = $1", [property.id]);
  expect(await distance()).toBe(false);
  await expect(db.query("UPDATE properties SET latitude = 91 WHERE id = $1", [property.id]))
    .rejects.toMatchObject({ code: "23514" });
});

test("a provider identity can map to only one home", async () => {
  const first = await insertFixture();
  const second = await insertFixture();
  const insert = (id: string) => db.query(`INSERT INTO property_sources (property_id, provider, external_id)
    VALUES ($1, 'fixture', 'external-1')`, [id]);
  await insert(first.id);
  await expect(insert(second.id)).rejects.toMatchObject({ code: "23505" });
});

test("sale prices and monthly rents cannot share a price period", async () => {
  const property = await insertFixture();
  const insert = (type: string, period: string | null) => db.query(`
    INSERT INTO listings (property_id, provider, external_listing_id, listing_type, status, price, price_period)
    VALUES ($1, 'fixture', $2, $3, 'fixture', 1000, $4)`, [property.id, randomUUID(), type, period]);
  await insert("sale", null);
  await insert("rental", "month");
  await expect(insert("sale", "month")).rejects.toMatchObject({ constraint: "listing_period" });
  await expect(insert("rental", null)).rejects.toMatchObject({ constraint: "listing_period" });
});

const market = {city:"Scottsdale",state:"AZ"};
const budget = {limit:2,periodStart:new Date("2026-01-01")};
const fixture = {
  id:"home-a",formattedAddress:"A, Scottsdale",addressLine1:"A",zipCode:"85251",
  ...market,latitude:33.49,longitude:-111.92,propertyType:"Single Family",status:"Active",
  bedrooms:3,bathrooms:2,lotSize:7000,price:600000,yearBuilt:1990,
};
const rows = [
  fixture,
  {...fixture,id:"home-b",formattedAddress:"B, Scottsdale",bedrooms:4,price:630000,yearBuilt:2020,lotSize:5000},
  {...fixture,id:"home-c",formattedAddress:"C, Scottsdale",bedrooms:4,price:690000,lotSize:10000},
  {...fixture,id:"home-d",formattedAddress:"D, Scottsdale",bedrooms:null,price:400000,lotSize:null},
];

test("two paged refreshes update canonical identities and reserve before every request", async () => {
  let calls = 0;
  const provider: SaleProvider = {
    id:"test-sales",capabilities:{activeSales:true,pageSize:3},
    async fetchPage(request) {
      calls++;
      const usage = await db.query("SELECT requests_attempted FROM provider_api_usage WHERE provider='test-sales'");
      expect(usage.rows[0].requests_attempted).toBe(calls);
      return normalizePage(rows.slice(request.offset,request.offset+request.limit),request);
    },
  };
  const options = {market,budget:{...budget,limit:4},pages:2,retries:0,offset:0};
  expect(await ingest(pool,provider,options)).toMatchObject({records_inserted:4,requests_attempted:2});
  fixture.price = 605000;
  expect(await ingest(pool,provider,options)).toMatchObject({records_updated:4,records_inserted:0});
  await expect(ingest(pool,provider,options)).rejects.toBeInstanceOf(BudgetExceeded);
  expect(calls).toBe(4);
  const result = await db.query("SELECT price::integer FROM listings WHERE provider='test-sales' ORDER BY external_listing_id");
  expect(result.rows).toEqual([{price:605000},{price:630000},{price:690000},{price:400000}]);
});

test("concurrent processes cannot overspend the last two attempts", async () => {
  const run = await db.query(`INSERT INTO ingestion_runs (market_key,provider,status)
    VALUES ('scottsdale-az','race','running') RETURNING id`);
  const results = await Promise.allSettled(Array.from({length:10},()=>reserve(pool,"race",budget,run.rows[0].id)));
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(2);
  expect(results.filter(r=>r.status==="rejected" && r.reason instanceof BudgetExceeded)).toHaveLength(8);
});
