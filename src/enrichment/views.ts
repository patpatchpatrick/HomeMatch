import "dotenv/config";
import { readFile } from "node:fs/promises";
import { openLocalDatabase } from "../db/client.js";
import { loadSample, matchesReview } from "./imagery-sample.js";
import { googleEmbed } from "./imagery-options.js";

const sites = await loadSample();
if (!matchesReview(sites))
  throw new Error("The sample changed. Review the panoramas again before importing.");
const links: Record<string, unknown> = JSON.parse(
  await readFile("data/experiments/google-embeds.json", "utf8"),
);
const entries = sites.flatMap((s) => {
  const url = googleEmbed(links[s.city + " " + s.sample]);
  return url ? [{ property: s.propertyId, lat: s.latitude, lon: s.longitude, url }] : [];
});
if (!entries.length) throw new Error("No reviewed Google Maps embeds");
const db = openLocalDatabase();
const client = await db.$client.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(hashtext('homematch-google-share'))");
  await client.query(
    "DELETE FROM property_images WHERE provider='google-share' AND image_type='street' AND property_id=ANY($1::uuid[])",
    [entries.map((e) => e.property)],
  );
  const result = await client.query(
    `
 INSERT INTO property_images(property_id,provider,external_image_id,image_url,image_type,attribution,license,is_primary)
 SELECT p.id,'google-share',p.id::text,r.url,'street','Google Maps','Google Maps Share embed only',true
 FROM jsonb_to_recordset($1::jsonb) r(property uuid,lat float8,lon float8,url text)
 JOIN properties p ON p.id=r.property AND p.latitude=r.lat AND p.longitude=r.lon`,
    [JSON.stringify(entries)],
  );
  if (result.rowCount !== entries.length) throw new Error("Location changed");
  await client.query("COMMIT");
  console.log("Registered Google neighborhood views", result.rowCount);
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  client.release();
  await db.$client.end();
}
