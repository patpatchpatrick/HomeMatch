import { unpack } from "../../widget/src/connection.js";
import type { ResultHome } from "../../widget/src/presentation.js";
import { fixtures } from "../fixture-provider.js";
import { indexWalkability } from "../../src/ingestion/walkability.js";
import { randomUUID } from "node:crypto";
import { streetPage, streetTicket } from "../../src/mcp/street.js";
import { renderWidget } from "../../src/mcp/resources.js";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { applyMigrations } from "../../src/db/client.js";
import { ingest } from "../../src/ingestion/ingest.js";
import { reserve, BudgetExceeded } from "../../src/ingestion/budget.js";
import { FeedError, type SaleProvider } from "../../src/providers/contracts.js";
import { normalizePage } from "../../src/providers/rentcast.js";
import { isolatedDatabase } from "../database.js";
import { PostgresSearchBackend } from "../../src/search/postgres.js";
import { SearchService } from "../../src/search/service.js";
import { once } from "node:events";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { createHttpServer, createStreetServer } from "../../src/mcp/http.js";
import { applyRecords } from "../../src/ingestion/property-records.js";
import { normalizeRecords } from "../../src/providers/property-records.js";
import { indexPlaces } from "../../src/ingestion/index-amenities.js";

const { db, pool, init, close } = isolatedDatabase();
beforeAll(async () => {
  await init();
  await applyMigrations(db);
}, 30000);
afterAll(close);

test("migrations run twice on an empty database and install both GiST indexes", async () => {
  const migrations = await db.query("SELECT id FROM drizzle.__drizzle_migrations");
  expect(migrations.rowCount).toBe(3);
  const indexes = await db.query(`
    SELECT indexname FROM pg_indexes WHERE schemaname = 'public'
    AND tablename IN ('properties', 'amenities') AND indexdef LIKE '%USING gist%'
    ORDER BY indexname`);
  expect(indexes.rows.map((row) => row.indexname)).toEqual(["amenities_point", "properties_point"]);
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
  const distance = async () =>
    (
      await db.query(
        `
    SELECT ST_DWithin(p.point, a.point, 120) AS nearby
    FROM properties p CROSS JOIN amenities a WHERE p.id = $1`,
        [property.id],
      )
    ).rows[0].nearby;
  expect(await distance()).toBe(true);
  await db.query("UPDATE properties SET latitude = 33.46 WHERE id = $1", [property.id]);
  expect(await distance()).toBe(false);
  await expect(
    db.query("UPDATE properties SET latitude = 91 WHERE id = $1", [property.id]),
  ).rejects.toMatchObject({ code: "23514" });
});

test("a provider identity can map to only one home", async () => {
  const first = await insertFixture();
  const second = await insertFixture();
  const insert = (id: string) =>
    db.query(
      `INSERT INTO property_sources (property_id, provider, external_id)
    VALUES ($1, 'fixture', 'external-1')`,
      [id],
    );
  await insert(first.id);
  await expect(insert(second.id)).rejects.toMatchObject({ code: "23505" });
});

test("sale prices and monthly rents cannot share a price period", async () => {
  const property = await insertFixture();
  const insert = (type: string, period: string | null) =>
    db.query(
      `
    INSERT INTO listings (property_id, provider, external_listing_id, listing_type, status, price, price_period)
    VALUES ($1, 'fixture', $2, $3, 'fixture', 1000, $4)`,
      [property.id, randomUUID(), type, period],
    );
  await insert("sale", null);
  await insert("rental", "month");
  await expect(insert("sale", "month")).rejects.toMatchObject({ constraint: "listing_period" });
  await expect(insert("rental", null)).rejects.toMatchObject({ constraint: "listing_period" });
});

const market = { city: "Scottsdale", state: "AZ" };
const budget = { limit: 2, periodStart: new Date("2026-01-01") };
const fixture = {
  id: "home-a",
  listingType: "New Construction",
  formattedAddress: "A, Scottsdale",
  addressLine1: "A",
  zipCode: "85251",
  ...market,
  latitude: 33.49,
  longitude: -111.92,
  propertyType: "Single Family",
  status: "Active",
  bedrooms: 3,
  bathrooms: 2,
  lotSize: 7000,
  price: 600000,
  yearBuilt: 1990,
};
const rows = [
  fixture,
  { ...fixture, id: "other-city", city: "Tempe" },
  {
    ...fixture,
    id: "home-b",
    hoa: { fee: 100 },
    formattedAddress: "B, Scottsdale",
    bedrooms: 4,
    price: 630000,
    yearBuilt: 2020,
    lotSize: 5000,
  },
  { ...fixture, id: "home-c", formattedAddress: "C, Scottsdale", bedrooms: 4, price: 690000, lotSize: 10000 },
  {
    ...fixture,
    id: "home-d",
    formattedAddress: "D, Scottsdale",
    bedrooms: null,
    price: 400000,
    lotSize: null,
  },
];

let calls = 0;
const options = { market, budget: { ...budget, limit: 4 }, pages: 2, retries: 0, offset: 0 };

const provider: SaleProvider = {
  id: "test-sales",
  capabilities: { activeSales: true, pageSize: 3 },
  async fetchPage(request) {
    calls++;
    const usage = await db.query(
      "SELECT requests_attempted FROM provider_api_usage WHERE provider='test-sales'",
    );
    expect(usage.rows[0].requests_attempted).toBe(calls);
    return normalizePage(rows.slice(request.offset, request.offset + request.limit), request);
  },
};
beforeAll(async () => {
  expect(await ingest(pool, provider, options)).toMatchObject({
    records_inserted: 4,
    requests_attempted: 2,
    records_skipped: 1,
    skipReasons: { outsideMarket: 1 },
  });
  fixture.price = 605000;
  expect(await ingest(pool, provider, options)).toMatchObject({ records_updated: 4, records_inserted: 0 });
});
test("two paged refreshes update canonical identities and reserve before every request", async () => {
  await expect(ingest(pool, provider, options)).rejects.toBeInstanceOf(BudgetExceeded);
  expect(calls).toBe(4);
  const source = await db.query(
    "SELECT metadata FROM property_sources WHERE provider='test-sales' AND external_id='home-a'",
  );
  expect(source.rows[0].metadata.saleSubtype).toBe("new_construction");
  const result = await db.query(
    "SELECT price::integer FROM listings WHERE provider='test-sales' ORDER BY external_listing_id",
  );
  expect(result.rows).toEqual([{ price: 605000 }, { price: 630000 }, { price: 690000 }, { price: 400000 }]);
});

test("concurrent processes cannot overspend the last two attempts", async () => {
  const run = await db.query(`INSERT INTO ingestion_runs (market_key,provider,status)
    VALUES ('scottsdale-az','race','running') RETURNING id`);
  const results = await Promise.allSettled(
    Array.from({ length: 10 }, () => reserve(pool, "race", budget, run.rows[0].id)),
  );
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(2);
  expect(results.filter((r) => r.status === "rejected" && r.reason instanceof BudgetExceeded)).toHaveLength(
    8,
  );
});

test("failed transient attempts and retries both consume the cap", async () => {
  let attempts = 0;
  const failing: SaleProvider = {
    ...provider,
    id: "failing",
    async fetchPage() {
      attempts++;
      throw new FeedError("Provider HTTP 503", true);
    },
  };
  await expect(ingest(pool, failing, { ...options, budget, retries: 1 })).rejects.toThrow("503");
  await expect(ingest(pool, failing, { ...options, budget })).rejects.toBeInstanceOf(BudgetExceeded);
  expect(attempts).toBe(2);
  const runs = await db.query(
    "SELECT status,requests_attempted FROM ingestion_runs WHERE provider='failing' ORDER BY requests_attempted DESC",
  );
  expect(runs.rows).toEqual([
    { status: "failed", requests_attempted: 2 },
    { status: "failed", requests_attempted: 0 },
  ]);
});

const service = new SearchService(new PostgresSearchBackend(pool));
const criteria = { cities: [market], minBedrooms: 3, maxPrice: 650000 };
const yard = { field: "lotSize", target: 7000, importance: "high" };
const office = { field: "bedrooms", target: 4, importance: "low", proxyFor: "office space" };

test("a price ceiling includes the exact price and excludes a dollar more", async () => {
  const atLimit = await service.search({ ...criteria, maxPrice: 605000 });
  expect(atLimit.homes).toMatchObject([{ price: 605000, bedrooms: 3 }]);

  const below = await service.search({ ...criteria, maxPrice: 604999 });
  expect(below.homes).toHaveLength(0);
});

test("duplicate legacy and explicit rules cannot inflate SQL fit", async () => {
  const query = {
    ...criteria,
    preferences: [
      { ...yard, importance: "medium" },
      { ...office, importance: "medium" },
    ],
  };
  const repeated = await service.search({
    ...query,
    criteria: [
      { field: "bedrooms", operator: "gte", value: 4, importance: "medium" },
      { field: "bedrooms", operator: "gte", value: 3, importance: "required" },
    ],
  });
  expect(repeated.homes.map((h) => h.score)).toEqual([0.5, 0.5]);
  expect(repeated.fieldCoverage).toHaveLength(4);
  expect(repeated.homes.map((h) => h.propertyId)).toEqual(
    (await service.search(query)).homes.map((h) => h.propertyId),
  );
});

test.each([2, 99])("offset %i is a recoverable page, distinct from no eligible homes", async (offset) => {
  const result = await service.search({ ...criteria, offset, limit: 1 });
  expect(result).toMatchObject({
    status: "page_out_of_range",
    total: 2,
    homes: [],
    message: expect.stringMatching(/page one/),
  });
  expect((await service.search({ ...result.criteria, offset: 0 })).homes).toHaveLength(1);
  expect((await service.search({ ...criteria, offset, maxPrice: 1 })).total).toBe(0);
});

test("a refinement can invalidate the current page without changing filters", async () => {
  const previous = await service.search({ ...criteria, offset: 1, limit: 1 });
  const next = await service.search({ ...previous.criteria, maxPrice: 605000 });
  expect(next).toMatchObject({
    status: "page_out_of_range",
    total: 1,
    criteria: { maxPrice: 605000, minBedrooms: 3 },
  });
});

test("a café and a property record cannot verify trailhead or pool availability", async () => {
  try {
    await db.query(
      `UPDATE properties SET features='{"record":{"cooling":true},"nearby":{"cafe":{"miles":0.3}}}' WHERE city='Scottsdale'`,
    );
    const result = await service.search({
      ...criteria,
      nearby: [{ category: "trailhead", maxMiles: 1, importance: "required" }],
    });
    expect(result).toMatchObject({
      status: "unverifiable",
      total: null,
      covered: [{ knownByField: { cafe: 4, trailhead: 0, pool: 0 } }],
    });
    expect((await service.search({ ...criteria, hasPool: true })).status).toBe("unverifiable");
    await db.query(`UPDATE properties SET features='{"record":{"pool":false}}' WHERE city='Scottsdale'`);
    expect(await service.search({ ...criteria, hasPool: true })).toMatchObject({ status: "empty", total: 0 });
  } finally {
    await db.query(`UPDATE properties SET features='{}' WHERE city='Scottsdale'`);
  }
});

test("hard filters exclude unknown bedrooms, wrong locations and over-budget listings", async () => {
  const result = await service.search(criteria);
  expect(result.total).toBe(2);
  expect(result.homes.every((h) => h.bedrooms! >= 3 && h.price! <= 650000 && h.city === market.city)).toBe(
    true,
  );
  expect((await service.search({ ...criteria, maxPrice: 700000 })).total).toBe(3);
  expect((await service.search({ ...criteria, minYearBuilt: 2015 })).total).toBe(1);
  expect((await service.search({ ...criteria, maxMonthlyHoa: 0 })).total).toBe(0);
  await expect(service.search({ ...criteria, minPrice: 700000 })).rejects.toThrow(/Conflicting required/);
  expect((await service.search({ ...criteria, listingType: "rental" })).status).toBe("unverifiable");
  expect((await service.search({ ...criteria, unsupportedRequirements: ["pool"] })).homes).toHaveLength(0);
  expect((await service.search({ cities: [{ city: "Austin", state: "TX" }] })).status).toBe("uncovered");
  await expect(service.search({ ...criteria, customSql: "invalid" })).rejects.toThrow();
});

test("rank before limiting, preserve ties, disclose proxies and unknown evidence", async () => {
  const input = { ...criteria, preferences: [yard, office], limit: 1 };
  const first = await service.search(input);
  expect(first.homes[0]).toMatchObject({ price: 605000, score: 0.75, evidenceCoverage: 1 });
  expect(first.homes[0]!.evidence[1]!.explanation).toContain("proxy");
  const next = await service.search({ ...input, offset: 1 });
  expect(next.homes[0]?.price).toBe(630000);
  const swapped = await service.search({
    ...criteria,
    preferences: [
      { ...yard, importance: "low" },
      { ...office, importance: "high" },
    ],
  });
  expect(swapped.homes[0]?.price).toBe(630000);
  const unknown = await service.search({ cities: [market], preferences: [yard], maxPrice: 500000 });
  expect(unknown.homes[0]).toMatchObject({ evidenceCoverage: 0, score: 0 });
  expect((await service.search(criteria)).homes).toEqual((await service.search(criteria)).homes);
  expect((await service.search({ ...input, offset: 10 })).total).toBe(2);
  const home = first.homes[0]!;
  expect((await service.details(home.propertyId, home.listingId))?.price).toBe(home.price);
});

test("price sorting filters before pagination, keeps partial fits and can show all eligible homes", async () => {
  const input = {
    cities: [market],
    minBedrooms: 3,
    sort: "priceAsc",
    preferences: [office, { ...yard, target: 9000 }],
    limit: 1,
  };
  const first = await service.search(input);
  expect(first).toMatchObject({
    status: "matches",
    total: 2,
    priceFit: { eligible: 3, positive: 2, unverified: 0 },
    homes: [{ price: 630000, score: 0.25 }],
  });
  expect(first.fieldCoverage.map((field) => field.otherwiseEligible)).toEqual([4, 3, 3]);
  expect((await service.search({ ...input, offset: 1 })).homes).toMatchObject([{ price: 690000, score: 1 }]);
  expect((await service.search({ ...input, sort: "priceDesc" })).homes).toMatchObject([{ price: 690000 }]);
  const all = await service.search({ ...input, includeAllByPrice: true, limit: 10 });
  expect(all.homes.map((h) => h.price)).toEqual([605000, 630000, 690000]);
  expect(all.total).toBe(3);
  expect(all.priceFit).toEqual(first.priceFit);
  expect(await service.search({ ...input, preferences: [] })).toMatchObject({ total: 3, priceFit: null });
  expect(await service.search({ ...input, sort: "relevance" })).toMatchObject({ total: 3, priceFit: null });
});

test("zero preference results never trigger changes to the requirements or hide review rows", async () => {
  const input = { ...criteria, sort: "priceDesc", preferences: [{ ...yard, target: 12000 }] };
  const misses = await service.search(input);
  expect(misses).toMatchObject({
    status: "no_preference_matches",
    total: 0,
    homes: [],
    suggestions: [],
    priceFit: { eligible: 2, positive: 0, unverified: 0 },
  });
  const unknown = await service.search({ ...input, preferences: [], preferWalkability: "low" });
  expect(unknown).toMatchObject({
    status: "no_preference_matches",
    total: 0,
    priceFit: { eligible: 2, positive: 0, unverified: 2 },
  });
  expect(unknown.message).toContain("can't verify");
  const review = await service.search({
    ...input,
    criteria: [{ field: "pool", operator: "unknown", importance: "required" }],
  });
  expect(review).toMatchObject({ status: "unknown_only", total: 2, priceFit: null });
});

test("comparison preserves search scores and selection order across pages", async () => {
  const input = { ...criteria, maxPrice: 700000, preferences: [yard, office], sort: "priceAsc" };
  const search = await service.search(input);
  expect(search.comparisonSuggestion).toMatchObject({ homeNumbers: [1, 3] });
  const order = [search.homes[2]!, search.homes[0]!, search.homes[1]!];
  const propertyIds = order.map((h) => h.propertyId);
  const result = await service.compare({
    propertyIds,
    criteria: { ...search.criteria, limit: 1, offset: 1 },
  });
  expect(result?.homes.map((h) => [h.homeNumber, h.propertyId, h.score, h.evidenceCoverage])).toEqual(
    order.map((h) => [h.homeNumber, h.propertyId, h.score, h.evidenceCoverage]),
  );
  expect(result?.homes[1]).toMatchObject({
    priceDifference: -85000,
    areaDifference: null,
    pricePerSqFt: null,
  });
  expect(result?.takeaway).toContain("$85,000");
  expect(result?.appliedCriteria).toEqual(search.appliedCriteria);
  expect(result?.homes[1]?.evidence.map((e) => e.field)).toEqual(search.appliedCriteria.map((r) => r.field));
  expect(await service.compare({ propertyIds, criteria })).toBeNull();
  expect(await service.compare({ propertyIds: [propertyIds[1], randomUUID()], criteria })).toBeNull();
  expect(await service.compare({ propertyIds, criteria: { ...input, dataset: "sample" } })).toBeNull();
  for (const ids of [
    propertyIds.slice(0, 1),
    [...propertyIds, randomUUID()],
    [propertyIds[0], propertyIds[0]],
  ]) {
    await expect(service.compare({ propertyIds: ids, criteria: input })).rejects.toThrow();
  }
});

test("comparison distinguishes missing evidence from a verified miss and honors price views", async () => {
  const input = {
    cities: [market],
    preferences: [{ ...yard, target: 9000 }],
    sort: "priceAsc",
    includeAllByPrice: true,
  };
  const search = await service.search(input);
  const propertyIds = search.homes.slice(0, 2).map((h) => h.propertyId);
  const result = await service.compare({ propertyIds, criteria: search.criteria });
  expect(result?.homes.map((h) => h.evidence[0]?.state)).toEqual(["unknown", "unmet"]);
  expect(result?.takeaway).not.toContain("highest preference fit");
  expect(await service.compare({ propertyIds, criteria: { ...input, includeAllByPrice: false } })).toBeNull();
});

test("PostGIS radius is measured in miles", async () => {
  const radius = { latitude: 33.5, longitude: -111.92, miles: 1 };
  expect((await service.search({ ...criteria, radius })).total).toBe(2);
  expect((await service.search({ ...criteria, radius: { ...radius, miles: 0.5 } })).total).toBe(0);
});

test("SDK client searches the isolated database, refines and reads a listing", async () => {
  const server = createHttpServer(service);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("No listener");
  const client = new Client({ name: "integration", version: "1" });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${addr.port}/mcp`)));
    const tools = await client.listTools();
    expect(tools.tools.map((t) => t.name)).toEqual([
      "check_connection",
      "search_homes",
      "get_coverage",
      "get_home_details",
      "compare_homes",
    ]);
    expect(tools.tools.every((t) => t.annotations?.readOnlyHint)).toBe(true);
    const brand = client.getServerVersion()?.icons;
    expect(brand).toMatchObject([
      { mimeType: "image/png", sizes: ["64x64"], src: expect.stringMatching(/^data:image\/png;base64,/) },
    ]);
    const png = Buffer.from(brand![0]!.src.split(",")[1]!, "base64");
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([64, 64]);
    for (const tool of tools.tools) expect(tool.icons).toEqual(brand);
    const coverage = await client.callTool({ name: "get_coverage", arguments: {} });
    expect(coverage.structuredContent).toMatchObject({
      partial: true,
      markets: [{ city: "Scottsdale", count: 4 }],
    });
    const search = await client.callTool({ name: "search_homes", arguments: criteria });
    expect(search.structuredContent).toMatchObject({ total: 2 });
    const result = search.structuredContent as Awaited<ReturnType<typeof service.search>>;
    const compareArgs = { propertyIds: result.homes.map((h) => h.propertyId), criteria: result.criteria };
    const compared = await client.callTool({ name: "compare_homes", arguments: compareArgs });
    expect(compared.structuredContent).toMatchObject({
      kind: "comparison",
      homes: [
        { homeNumber: 1, score: null },
        { homeNumber: 2, score: null },
      ],
    });
    expect(compared._meta).toHaveProperty("galleries");
    expect(JSON.stringify(compared.structuredContent)).not.toContain('"photos":');
    const compareUi = tools.tools.find((t) => t.name === "compare_homes")?._meta?.ui as {
      resourceUri: string;
    };
    expect((await client.readResource({ uri: compareUi.resourceUri })).contents[0]).toMatchObject({
      text: expect.stringContaining("Compare homes"),
    });
    const stale = await client.callTool({
      name: "compare_homes",
      arguments: { ...compareArgs, criteria: { ...criteria, maxPrice: 610000 } },
    });
    expect(stale.isError).toBe(true);
    const next = await client.callTool({
      name: "search_homes",
      arguments: { ...result.criteria, maxPrice: 700000 },
    });
    expect(next.structuredContent).toMatchObject({ total: 3 });
    const poolRule = { field: "pool", operator: "eq", value: true, importance: "required" };
    const missing = await client.callTool({
      name: "search_homes",
      arguments: { ...criteria, criteria: [poolRule] },
    });
    // Three have no confirmed conflict. Only two have verified bedrooms.
    expect(missing.structuredContent).toMatchObject({
      status: "unverifiable",
      homes: [],
      unresolved: 3,
      suggestions: [{ review: true, total: 2, label: "Show 2 homes with unknown pool status" }],
    });
    const review = (missing.structuredContent as Awaited<ReturnType<typeof service.search>>).suggestions[0]!;
    const reviewed = await client.callTool({ name: "search_homes", arguments: review.criteria });
    expect(reviewed.structuredContent).toMatchObject({ status: "unknown_only", total: 2 });
    const unknownComparison = await client.callTool({
      name: "compare_homes",
      arguments: { ...compareArgs, criteria: review.criteria },
    });
    expect(unknownComparison.structuredContent).toMatchObject({ status: "unknown_only" });
    expect(unknownComparison.content).toContainEqual({
      type: "text",
      text: expect.stringContaining("Review only"),
    });
    const optional = await client.callTool({
      name: "search_homes",
      arguments: { ...criteria, criteria: [{ ...poolRule, importance: "high" }] },
    });
    expect(optional.structuredContent).toMatchObject({
      total: 2,
      homes: [
        { score: 0, evidenceCoverage: 0 },
        { score: 0, evidenceCoverage: 0 },
      ],
    });
    const home = result.homes[0]!;
    const detail = await client.callTool({
      name: "get_home_details",
      arguments: { propertyId: home.propertyId },
    });
    expect(detail.structuredContent).toMatchObject({
      home: { address: home.address, listingId: home.listingId },
    });
    expect(search.content).toContainEqual({
      type: "text",
      text: expect.stringContaining("Showing 1–2 of 2 eligible"),
    });
    const ui = tools.tools.find((t) => t.name === "search_homes")?._meta?.ui as { resourceUri: string };
    const resource = await client.readResource({ uri: ui.resourceUri });
    expect(resource.contents[0]).toMatchObject({
      text: expect.stringContaining('data-local="false"'),
      _meta: {
        "openai/widgetDescription": expect.stringContaining("View property details"),
        ui: {
          csp: { frameDomains: ["https://www.google.com"], resourceDomains: ["https://cdn.repliers.io"] },
        },
      },
    });
  } finally {
    await client.close();
    server.close();
    await once(server, "close");
  }
});

test("exact ID and unit joins, safe replay and garage types protect mandatory requirements", async () => {
  expect((await service.search({ ...criteria, hasPool: true })).status).toBe("unverifiable");
  await pool.query(`INSERT INTO property_sources(property_id,provider,external_id)
    SELECT property_id,'rentcast',external_id FROM property_sources WHERE provider='test-sales' ON CONFLICT DO NOTHING`);
  const stamp = "2026-12-14T00:00:00Z";
  const data = normalizeRecords(
    [
      {
        ...fixture,
        owner: { name: "Sensitive" },
        features: { garage: true, garageType: "Carport", garageSpaces: 2, pool: false, secret: "ignore" },
      },
      {
        ...fixture,
        id: "home-b",
        hoa: { fee: 100 },
        features: { garage: true, garageType: "Garage", garageSpaces: 2, pool: true },
      },
      { ...fixture, id: "home-c", addressLine2: "Unit B", features: { pool: true } },
    ],
    stamp,
  );
  expect(JSON.stringify(data)).not.toMatch(/Sensitive|secret|owner/);
  expect((await applyRecords(pool, data)).updated).toBe(2);
  expect((await applyRecords(pool, data)).updated).toBe(0);
  expect((await service.search({ ...criteria, minGarageSpaces: 2 })).homes.map((h) => h.price)).toEqual([
    630000,
  ]);
  expect((await service.search({ cities: [market], hasPool: true })).total).toBe(1);
  const negative = await service.search({ cities: [market], hasPool: false });
  expect(negative.total).toBe(1);
  expect(negative.homes[0]?.record).toMatchObject({ parkingType: "Carport", parkingSpaces: 2 });
  expect(negative.homes[0]?.record).not.toHaveProperty("garage");
  await pool.query("UPDATE properties SET features=features-'record' WHERE city='Scottsdale'");
});

test("SQL ranks a pool above unknown and unknown above no before pagination", async () => {
  const poolRule = { field: "pool", operator: "eq", value: true, importance: "high" };
  const beds = { field: "bedrooms", operator: "gte", value: 3, importance: "required" };
  const args = { cities: [market], criteria: [poolRule, beds] };
  try {
    await pool.query(`UPDATE properties p SET features=coalesce(p.features,'{}')||
     jsonb_build_object('record',jsonb_build_object('pool',l.price=630000))
     FROM listings l WHERE l.property_id=p.id AND p.city='Scottsdale' AND l.price IN (605000,630000)`);
    const ranked = await service.search(args);
    expect(ranked.homes.map((h) => [h.price, h.score, h.evidenceCoverage, h.missWeight])).toEqual([
      [630000, 1, 1, 0],
      [690000, 0, 0, 0],
      [605000, 0, 1, 3],
    ]);
    const page = await service.search({ ...args, offset: 1, limit: 1 });
    expect(page.homes).toEqual([ranked.homes[1]]);
    expect(page.fieldCoverage[0]).toMatchObject({
      otherwiseEligible: 3,
      known: 2,
      unknown: 1,
      confirmedMatches: 1,
      confirmedFailures: 1,
    });
    const byPrice = await service.search({ ...args, sort: "priceAsc" });
    expect(byPrice).toMatchObject({
      total: 1,
      homes: [{ price: 630000 }],
      priceFit: { eligible: 3, positive: 1, unverified: 1 },
    });
    const hard = await service.search({ ...args, criteria: [{ ...poolRule, importance: "required" }, beds] });
    expect(hard.homes.map((h) => h.price)).toEqual([630000]);
    const review = await service.search(hard.suggestions[0]!.criteria);
    expect(review.status).toBe("unknown_only");
    expect(review.homes.map((h) => h.price)).toEqual([690000]);
    const tooStrict = await service.search({
      ...args,
      maxPrice: 610000,
      criteria: [{ ...poolRule, importance: "required" }, beds],
    });
    const alternative = tooStrict.suggestions.find((s) => s.label.includes("without the pool"));
    expect(alternative?.total).toBe(1);
    expect((await service.search(alternative!.criteria)).homes.map((h) => h.price)).toEqual([605000]);
    const reversed = await service.search({ ...args, criteria: [{ ...poolRule, value: false }, beds] });
    expect(reversed.homes.map((h) => h.price)).toEqual([605000, 690000, 630000]);
    const combined = await service.search({
      ...args,
      criteria: [beds, poolRule, { field: "price", operator: "lte", value: 610000, importance: "low" }],
    });
    expect(combined.homes.map((h) => [h.price, h.score])).toEqual([
      [630000, 0.75],
      [605000, 0.25],
      [690000, 0],
    ]);
  } finally {
    await pool.query("UPDATE properties SET features=features-'record' WHERE city='Scottsdale'");
  }
});

test("map enrichment ranks and filters by straight-line distances without overwriting property records", async () => {
  await pool.query(`INSERT INTO property_sources(property_id,provider,external_id)
    SELECT property_id,'rentcast',external_id FROM property_sources WHERE provider='test-sales' ON CONFLICT DO NOTHING`);
  await applyRecords(
    pool,
    normalizeRecords({ ...fixture, id: "home-b", features: { pool: true } }, "2026-12-15T00:00:00Z"),
  );
  const osm3s = { timestamp_osm_base: "2026-12-14T00:00:00Z" };
  const parks = {
    osm3s,
    elements: [
      {
        id: 20,
        type: "way",
        tags: { leisure: "park", name: "Park" },
        geometry: [
          { lat: 33.49, lon: -111.92 },
          { lat: 33.51, lon: -111.92 },
          { lat: 33.49, lon: -111.9 },
          { lat: 33.49, lon: -111.92 },
        ],
      },
    ],
  };
  const cafes = {
    osm3s,
    elements: [
      { id: 15, type: "node", tags: { amenity: "cafe", name: "Test Café" }, lat: 33.4905, lon: -111.92 },
    ],
  };
  await indexPlaces(pool, parks, cafes);
  await indexPlaces(pool, parks, cafes);
  const request = { category: "cafe", maxMiles: 0.1 };
  const result = await service.search({ ...criteria, nearby: [request] });
  expect(result.homes[0]?.nearby.cafe?.name).toBe("Test Café");
  expect(result.homes[0]?.score).toBe(1);
  expect(result.homes[0]?.evidence[0]?.explanation).toContain("straight-line");
  expect(
    (await service.search({ ...criteria, nearby: [{ ...request, importance: "required", maxMiles: 0.01 }] }))
      .total,
  ).toBe(0);
  expect(
    (await service.search({ ...criteria, hasPool: true, nearby: [{ ...request, importance: "required" }] }))
      .total,
  ).toBe(1);
  await expect(service.search({ ...criteria, nearby: [{ ...request, maxMiles: 3 }] })).rejects.toThrow();
  await expect(indexPlaces(pool, parks, { ...cafes, remark: "timed out" })).rejects.toThrow();
  expect((await pool.query("SELECT count(*)::int FROM amenities WHERE provider='osm'")).rows[0].count).toBe(
    2,
  );
  await pool.query("UPDATE properties SET features=features-'record' WHERE city='Scottsdale'");
});

test("walkability is opt-in, geographically unique and independent from eligibility", async () => {
  const group = (id: string, west: number, east: number, score: number) => ({
    properties: { GEOID20: id, NatWalkInd: score },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [west, 33.4],
          [east, 33.4],
          [east, 33.5],
          [west, 33.5],
          [west, 33.4],
        ],
      ],
    },
  });
  const snapshot = {
    source: "https://geodata.epa.gov/arcgis/rest/services/OA/WalkabilityIndex/MapServer/0/query",
    retrievedAt: "2026-12-14T00:00:00Z",
    count: 2,
    features: [group("040130000001", -111.93, -111.91, 10.5), group("040130000002", -111.91, -111.89, 20)],
  };
  const before = await service.search(criteria);
  expect((await service.search({ ...criteria, minWalkabilityIndex: 10 })).status).toBe("unverifiable");
  await pool.query("UPDATE properties SET longitude=-111.90 WHERE formatted_address='B, Scottsdale'");
  await pool.query("UPDATE properties SET longitude=-111.91 WHERE formatted_address='D, Scottsdale'");
  try {
    const imported = await indexWalkability(pool, snapshot);
    expect(imported.find((r) => r.city === "Scottsdale")).toMatchObject({
      matched: 3,
      ambiguous: 1,
      changed: 3,
    });
    expect((await indexWalkability(pool, snapshot)).every((r) => r.changed === 0)).toBe(true);
    await expect(indexWalkability(pool, { ...snapshot, count: 3 })).rejects.toThrow();
    await expect(
      indexWalkability(pool, { ...snapshot, features: Array(2).fill(snapshot.features[0]) }),
    ).rejects.toThrow();
    const unchanged = await service.search(criteria);
    expect(unchanged.homes.map((h) => h.propertyId)).toEqual(before.homes.map((h) => h.propertyId));
    expect(unchanged.homes.every((h) => h.score === null)).toBe(true);
    const ranked = await service.search({ ...criteria, preferWalkability: "high" });
    expect(ranked.homes.map((h) => [h.price, h.score])).toEqual([
      [630000, 1],
      [605000, 0.5],
    ]);
    const weighted = await service.search({ ...criteria, preferWalkability: "low", preferences: [yard] });
    expect(weighted.homes[0]).toMatchObject({ price: 605000, score: 0.875, evidenceCoverage: 1 });
    const strict = await service.search({ ...criteria, minWalkabilityIndex: 20 });
    expect(strict.total).toBe(1);
    expect(strict.homes[0]?.score).toBeNull();
    expect((await service.details(strict.homes[0]!.propertyId))?.area.band).toBe("Most walkable");
    const missing = { cities: [market], maxPrice: 400000 };
    expect((await service.search({ ...missing, preferWalkability: "high" })).homes[0]).toMatchObject({
      walkability: null,
      score: 0,
      evidenceCoverage: 0,
    });
    expect((await service.search({ ...missing, minWalkabilityIndex: 1 })).total).toBe(0);
  } finally {
    await pool.query(
      "UPDATE properties SET longitude=-111.92, features=features-'walkability' WHERE city='Scottsdale'",
    );
  }
});

test("a coverage gap keeps the criteria, and empty searches suggest only measured changes", async () => {
  const tempe = { city: "Tempe", state: "AZ" };
  const gap = await service.search({ ...criteria, cities: [tempe] });
  expect(gap).toMatchObject({
    status: "uncovered",
    total: null,
    homes: [],
    criteria: { minBedrooms: 3 },
    alternatives: [{ city: "Scottsdale", dataset: "real" }],
  });
  expect(gap.message).toContain("Scottsdale");
  const mixed = await service.search({ ...criteria, cities: [market, tempe] });
  expect(mixed.message).toContain("Tempe");
  expect(mixed.message).toContain("Scottsdale");
  expect(mixed.total).toBe(2);
  const empty = await service.search({ ...criteria, maxPrice: 600000 });
  expect(empty).toMatchObject({
    status: "insufficient_evidence",
    unresolved: 1,
    homes: [],
    total: 0,
    criteria: { maxPrice: 600000 },
  });
  const trial = empty.suggestions[0]!;
  expect(trial).toMatchObject({ criteria: { maxPrice: 650000, minBedrooms: 3 }, total: 2 });
  expect((await service.search(trial.criteria)).total).toBe(trial.total);
});

test("Austin samples stay separate on replay, in MCP and in regional enrichment", async () => {
  const austin = { city: "Austin", state: "TX" };
  const media = "https://cdn.repliers.io/sample/IMG-test_0.jpg?class=medium";
  const demo: SaleProvider = {
    id: "fixture-sample",
    capabilities: { activeSales: true, sample: true, pageSize: 1 },
    async fetchPage() {
      const base = normalizePage([fixture], { market, offset: 0, limit: 1 }).records[0]!;
      return {
        records: [
          {
            ...base,
            home: {
              ...base.home,
              ...austin,
              latitude: 30.3,
              longitude: -97.7,
              formattedAddress: "Austin fixture",
              zipCode: "78701",
            },
            facts: { pool: true, garage: true, garageType: "Garage", garageSpaces: 2 },
            photos: [{ externalId: "000", url: media, attribution: "Sample", license: "testing" }],
          },
        ],
        received: 1,
        nextOffset: null,
      };
    },
  };
  const opts = { ...options, market: austin, pages: 1 };
  await ingest(pool, demo, opts);
  expect(await ingest(pool, demo, opts)).toMatchObject({ records_updated: 1 });
  const query = { cities: [austin], minGarageSpaces: 2, hasPool: true };
  const result = await service.search(query);
  expect(await service.search({ ...query, maxMonthlyHoa: 0 })).toMatchObject({
    status: "unverifiable",
    total: null,
  });
  expect(result).toMatchObject({
    total: 1,
    criteria: { dataset: "sample" },
    homes: [{ photos: [media], sample: true }],
    covered: [{ homesWithPhotos: 1 }],
  });
  expect((await service.search({ ...query, dataset: "real" })).status).toBe("uncovered");
  const mixed = await service.search({ ...criteria, cities: [market, austin] });
  expect(mixed.homes.every((h) => !h.sample && h.city === market.city)).toBe(true);
  expect(mixed.uncovered).toEqual([austin]);
  const before = await service.search(criteria);
  const epa = {
    source: "https://geodata.epa.gov/arcgis/rest/services/OA/WalkabilityIndex/MapServer/0/query",
    retrievedAt: "2026-12-14T00:00:00Z",
    count: 1,
    features: [
      {
        properties: { GEOID20: "484530000001", NatWalkInd: 12 },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [-98, 30],
              [-97, 30],
              [-97, 31],
              [-98, 31],
              [-98, 30],
            ],
          ],
        },
      },
    ],
  };
  await expect(indexWalkability(pool, epa)).rejects.toThrow("Wrong EPA region");
  expect(await indexWalkability(pool, epa, "austin")).toMatchObject([{ matched: 1 }]);
  const ring = [
    [-97.705, 30.295],
    [-97.695, 30.295],
    [-97.695, 30.305],
    [-97.705, 30.305],
    [-97.705, 30.295],
  ].map(([lon, lat]) => ({ lat, lon }));
  const parks = {
    osm3s: { timestamp_osm_base: "2026-12-14T00:00:00Z" },
    elements: [{ type: "way", id: 99887, tags: { leisure: "park", name: "Example Park" }, geometry: ring }],
  };
  await expect(indexPlaces(pool, parks)).rejects.toThrow("Wrong OSM region");
  expect((await indexPlaces(pool, parks, undefined, "austin")).homesChecked).toBe(1);
  expect((await service.search(criteria)).homes).toEqual(before.homes);
  const app = createHttpServer(service);
  app.listen(0, "127.0.0.1");
  await once(app, "listening");
  const addr = app.address();
  if (!addr || typeof addr === "string") throw new Error();
  const client = new Client({ name: "test", version: "1" });
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL("http://127.0.0.1:" + addr.port + "/mcp")),
    );
    const search = await client.callTool({
      name: "search_homes",
      arguments: {
        ...query,
        minWalkabilityIndex: 12,
        nearby: [{ category: "park", importance: "required", maxMiles: 0.5 }],
      },
    });
    expect(search.structuredContent).toMatchObject({ total: 1, homes: [{ photoCount: 1, sample: true }] });
    expect(unpack(search).homes[0]!.photos).toEqual([media]);
    expect(JSON.stringify(search.structuredContent)).not.toContain(media);
    expect(JSON.stringify(search.structuredContent)).not.toContain(media);
    expect(JSON.stringify(search._meta)).toContain(media);
    expect(JSON.stringify(search.content)).toContain("simulated");
    const info = await client.callTool({
      name: "get_home_details",
      arguments: { propertyId: result.homes[0]!.propertyId },
    });
    expect(info.structuredContent).toMatchObject({ home: { sample: true, photoCount: 1 } });
    expect(JSON.stringify(info.content)).toContain("Simulated");
  } finally {
    await client.close();
    app.close();
  }
});

test("the optional Street View browser key stays outside the widget and MCP search", async () => {
  const home = (await service.search(criteria)).homes[0]!;
  const value = "browser-only-test-value";
  try {
    vi.stubEnv("HOMEMATCH_STREET_ORIGIN", "http://127.0.0.1:3100");
    vi.stubEnv("GOOGLE_MAPS_EMBED_BROWSER_KEY", "");
    expect(await streetPage(service, home.propertyId)).toBeUndefined();
    vi.stubEnv("GOOGLE_MAPS_EMBED_BROWSER_KEY", value);
    expect(await streetPage(service, "not-an-id")).toBeUndefined();
    vi.stubEnv("GOOGLE_STREET_VIEW_METADATA_KEY", "");
    const nearby = await streetPage(service, home.propertyId, 50);
    expect(nearby).toContain("https://www.google.com/maps/embed/v1/streetview?");
    expect(nearby).toContain("radius=50&amp;source=outdoor");
    expect(await streetPage(service, home.propertyId, 150)).toContain("radius=150&amp;source=outdoor");
    const frames = createStreetServer(service);
    frames.listen(0, "127.0.0.1");
    await once(frames, "listening");
    try {
      const addr = frames.address();
      if (!addr || typeof addr === "string") throw new Error("No street listener");
      const base = `http://127.0.0.1:${addr.port}`;
      const path = `/street/${home.propertyId}/${streetTicket(home.propertyId)}`;
      for (const route of ["/", "/mcp", "/health", "/street/" + home.propertyId, path + "?view=bad"])
        expect((await fetch(base + route)).status).toBe(404);
      const response = await fetch(base + path);
      expect(response.headers.get("Cache-Control")).toContain("no-store");
      expect(await response.text()).toContain("radius=150&amp;source=outdoor");
      expect(await (await fetch(base + path + "?view=250")).text()).toContain("radius=250");
      expect(await (await fetch(base + path + "?view=map")).text()).toContain("maptype=satellite");
    } finally {
      frames.close();
      await once(frames, "close");
    }
    const metadataKey = "test-metadata-key";
    vi.stubEnv("GOOGLE_STREET_VIEW_METADATA_KEY", metadataKey);
    const lookup = vi.fn(async () => Response.json({ status: "ZERO_RESULTS" }));
    vi.stubGlobal("fetch", lookup);
    const fallback = await streetPage(service, home.propertyId);
    expect(lookup).toHaveBeenCalledTimes(4);
    expect(fallback).toContain("maptype=satellite");
    expect(fallback).not.toContain(metadataKey);
    await streetPage(service, home.propertyId, "map");
    expect(lookup).toHaveBeenCalledTimes(4);
    for (const key of [value, metadataKey]) {
      expect(renderWidget()).not.toContain(key);
      expect(JSON.stringify(await service.search(criteria))).not.toContain(key);
    }
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("the public widget can open only signed previews on the configured demo host", async () => {
  const host = "127.0.0.1";
  const origin = "https://" + host;
  const key = "embed-browser-test-only";
  const server = createHttpServer(service, false, host);
  const client = new Client({ name: "preview-test", version: "1" });
  try {
    vi.stubEnv("GOOGLE_STREET_VIEW_METADATA_KEY", "");
    vi.stubEnv("GOOGLE_MAPS_EMBED_BROWSER_KEY", key);
    vi.stubEnv("HOMEMATCH_STREET_ORIGIN", origin);
    server.listen(0, host);
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw Error("Missing preview port");
    const base = "http://" + host + ":" + address.port;
    await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", base)));
    const tool = (await client.listTools()).tools.find((t) => t.name === "search_homes");
    const ui = tool?._meta?.ui as { resourceUri: string };
    const widget = await client.readResource({ uri: ui.resourceUri });
    expect(widget.contents[0]).toMatchObject({
      text: expect.stringContaining('data-street="' + origin + '"'),
      _meta: { ui: { csp: { frameDomains: ["https://www.google.com", origin] } } },
    });
    const result = await client.callTool({ name: "search_homes", arguments: criteria });
    expect(JSON.stringify([widget, result])).not.toContain(key);
    const home: ResultHome = unpack(result).homes[0]!;
    expect(home.streetTicket).toBeTruthy();
    expect(JSON.stringify(result.structuredContent)).not.toContain(home.streetTicket);
    const path = base + "/street/" + home.propertyId + "/" + home.streetTicket;
    const frame = await fetch(path);
    expect(frame.status).toBe(200);
    expect(frame.headers.get("cache-control")).toContain("no-store");
    expect(await frame.text()).toContain("maps/embed/v1/streetview?key=" + key);
    expect(await (await fetch(path + "?view=map")).text()).toContain("maptype=satellite");
    expect((await fetch(path, { method: "POST" })).status).toBe(404);
    expect((await fetch(path.replace(home.propertyId, randomUUID()))).status).toBe(404);
    vi.stubEnv("HOMEMATCH_STREET_ORIGIN", "https://other.example.com");
    expect((await fetch(path)).status).toBe(404);
    vi.stubEnv("HOMEMATCH_STREET_ORIGIN", origin);
    vi.stubEnv("GOOGLE_MAPS_EMBED_BROWSER_KEY", "");
    expect((await fetch(path)).status).toBe(404);
  } finally {
    vi.unstubAllEnvs();
    await client.close();
    server.close();
    await once(server, "close");
  }
});

test("Tempe becomes searchable after ingestion and participates in both Arizona enrichment jobs", async () => {
  const tempe = { city: "Tempe", state: "AZ" };
  const homes = [
    {
      ...fixture,
      ...tempe,
      formattedAddress: "Fixture, Tempe",
      id: "tempe-fixture",
      zipCode: "85281",
      latitude: 33.43,
      longitude: -111.94,
    },
  ];
  const provider: SaleProvider = {
    id: "fixture-tempe",
    capabilities: { activeSales: true, pageSize: 500 },
    async fetchPage(request) {
      return normalizePage(homes, request);
    },
  };
  const query = {
    cities: [tempe],
    minWalkabilityIndex: 10,
    nearby: [{ category: "park", importance: "required", maxMiles: 0.5 }],
  };
  expect((await service.search(query)).status).toBe("uncovered");
  await ingest(pool, provider, { market: tempe, budget, pages: 1, offset: 0, retries: 0 });
  expect((await service.search(query)).status).toBe("unverifiable");
  const ring = [
    [-111.95, 33.42],
    [-111.93, 33.42],
    [-111.93, 33.44],
    [-111.95, 33.44],
    [-111.95, 33.42],
  ];
  await indexWalkability(pool, {
    source: "https://geodata.epa.gov/arcgis/rest/services/OA/WalkabilityIndex/MapServer/0/query",
    retrievedAt: "2026-12-15T00:00:00Z",
    count: 1,
    features: [
      {
        properties: { GEOID20: "040130000003", NatWalkInd: 13 },
        geometry: { type: "Polygon", coordinates: [ring] },
      },
    ],
  });
  await indexPlaces(pool, {
    osm3s: { timestamp_osm_base: "2026-12-15T00:00:00Z" },
    elements: [
      {
        type: "way",
        id: 88,
        tags: { leisure: "park", name: "Fixture park" },
        geometry: ring.map(([lon, lat]) => ({ lon, lat })),
      },
    ],
  });
  expect(await service.search(query)).toMatchObject({
    status: "matches",
    total: 1,
    homes: [{ city: "Tempe", nearby: { park: { name: "Fixture park" } } }],
  });
});

test("an isolated fixture preview discloses synthetic data in every property tool", async () => {
  const preview = isolatedDatabase();
  const server = createHttpServer(new SearchService(new PostgresSearchBackend(preview.pool)), true);
  const client = new Client({ name: "fixture-review", version: "1" });
  try {
    await preview.init();
    for (const city of ["Phoenix", "Scottsdale"])
      await ingest(preview.pool, fixtures, { ...options, market: { city, state: "AZ" }, pages: 1 });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing address");
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${address.port}/mcp`)));
    const call = async (name: string, args: Record<string, unknown>) => {
      const response = await client.callTool({ name, arguments: args });
      expect(response.content).toContainEqual({ type: "text", text: expect.stringMatching(/synthetic/i) });
      return response.structuredContent;
    };
    const coverage = await call("get_coverage", {});
    expect(coverage).toMatchObject({
      markets: [
        { dataset: "fixture", count: 5 },
        { dataset: "fixture", count: 5 },
      ],
    });
    const result = (await call("search_homes", { ...criteria, limit: 2 })) as Awaited<
      ReturnType<typeof service.search>
    >;
    expect(result).toMatchObject({
      criteria: { dataset: "fixture" },
      disclosure: expect.stringMatching(/Synthetic/),
      covered: [{ dataset: "fixture" }],
    });
    const ids = result.homes.map((h) => h.propertyId);
    expect(ids).toHaveLength(2);
    expect(await call("get_home_details", { propertyId: ids[0] })).toMatchObject({
      home: { fixture: true, sample: false },
    });
    expect(await call("compare_homes", { propertyIds: ids, criteria: result.criteria })).toMatchObject({
      homes: [{ fixture: true }, { fixture: true }],
    });
    const real = await client.callTool({ name: "search_homes", arguments: { ...criteria, dataset: "real" } });
    expect(real.structuredContent).toMatchObject({ status: "uncovered" });
  } finally {
    await client.close();
    if (server.listening) server.close();
    await preview.close();
  }
});
