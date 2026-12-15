import "dotenv/config";
import { marketKey } from "../domain/property.js";
import { parseArgs } from "node:util";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import { openLocalDatabase } from "../db/client.js";
import { fetchRecords } from "../providers/property-records.js";
import { FeedError } from "../providers/contracts.js";
import { applyRecords } from "../ingestion/property-records.js";
import { reserve, BudgetExceeded } from "../ingestion/budget.js";

async function run() {
  const { values } = parseArgs({
    options: {
      live: { type: "boolean" },
      file: { type: "string" },
      property: { type: "string" },
      "dry-run": { type: "boolean" },
    },
  });
  const db = openLocalDatabase();
  const pool = db.$client;
  try {
    if (values.file !== undefined) {
      if (values.live || values.property || values["dry-run"]) throw new Error();
      console.log(await applyRecords(pool, JSON.parse(await readFile(values.file, "utf8"))));
      return;
    }
    const property = values.property === undefined ? null : z.uuid().parse(values.property);
    // Choose a small cluster from the actual sale index before reserving any quota.
    const {
      rows: [home],
    } = await pool.query(
      `
    SELECT p.latitude,p.longitude,p.city,p.state,s.external_id,
      (SELECT count(*) FROM properties q WHERE q.property_type='Single Family' AND q.bedrooms BETWEEN 3 AND 4
       AND NOT(coalesce(q.features,'{}'::jsonb) ? 'record') AND ST_DWithin(q.point,p.point,0.35*1609.344)) AS neighbors
    FROM properties p JOIN property_sources s ON p.id=s.property_id AND s.provider='rentcast'
    WHERE (($1::uuid IS NULL AND p.city='Scottsdale' AND p.state='AZ' AND p.property_type='Single Family'
      AND p.bedrooms BETWEEN 3 AND 4) OR p.id=$1)
    AND NOT(coalesce(p.features,'{}'::jsonb) ? 'record')
    AND EXISTS(SELECT 1 FROM listings l WHERE l.property_id=p.id AND l.listing_type='sale' AND l.status='active')
    ORDER BY neighbors DESC,p.id LIMIT 1`,
      [property],
    );
    if (!home) throw new FeedError("No eligible unprocessed property");
    console.log({
      city: home.city,
      target: property ? "one property" : "0.35 mi cluster",
      potentialMatches: property ? 1 : Number(home.neighbors),
      maxAttempts: 1,
    });
    if (!values.live || values["dry-run"]) return;
    const key = z.string().min(1).parse(process.env.RENTCAST_API_KEY);
    const budget = {
      limit: z.coerce
        .number()
        .int()
        .min(0)
        .max(30)
        .parse(process.env.RENTCAST_REQUEST_BUDGET ?? 30),
      periodStart: new Date(z.iso.date().parse(process.env.RENTCAST_PERIOD_START ?? "2000-01-01")),
    };
    const {
      rows: [job],
    } = await pool.query(
      "INSERT INTO ingestion_runs(provider,market_key,status) VALUES('rentcast',$1,'running') RETURNING id",
      [marketKey(home)],
    );
    try {
      await reserve(pool, "rentcast", budget, job.id);
      const data = await fetchRecords(
        key,
        property ? { externalId: home.external_id } : { latitude: home.latitude, longitude: home.longitude },
      );
      await mkdir("data/records", { recursive: true });
      const file = "data/records/" + job.id + ".json";
      await writeFile(file, JSON.stringify(data), { mode: 0o600, flag: "wx" });
      const summary = await applyRecords(pool, data);
      await pool.query(
        "UPDATE ingestion_runs SET status='complete',completed_at=now(),records_received=$2,records_updated=$3,records_skipped=$2::int-$3::int WHERE id=$1",
        [job.id, data.received, summary.updated],
      );
      console.log({ file, ...summary });
    } catch (error) {
      await pool.query(
        "UPDATE ingestion_runs SET status='failed',completed_at=now(),sanitized_error_summary='Property enrichment failed' WHERE id=$1",
        [job.id],
      );
      throw error;
    }
  } finally {
    await pool.end();
  }
}
run().catch((e) => {
  console.error(
    e instanceof FeedError || e instanceof BudgetExceeded
      ? e.message
      : "Check feature arguments, settings, connection and local index",
  );
  process.exitCode = 1;
});
