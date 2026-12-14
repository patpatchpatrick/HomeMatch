import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, expect, test } from "vitest";
import { applyMigrations } from "../../src/db/client.js";

// Never read application credentials or DATABASE_URL in the integration suite.
const settings = {
  host: "127.0.0.1", port: 55433, user: "homematch_test",
  password: "homematch_test_local", connectionTimeoutMillis: 4000,
};
const database = "homematch_test_" + randomUUID().replaceAll("-", "");
const admin = new pg.Client({ ...settings, database: "homematch_test" });
const db = new pg.Client({ ...settings, database });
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
