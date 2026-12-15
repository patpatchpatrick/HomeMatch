import { createHash } from "node:crypto";
import { openLocalDatabase } from "../db/client.js";
import type { Coordinates } from "../domain/property.js";

export type Site = Coordinates & { city: "Phoenix" | "Scottsdale"; sample: number };
type Observation = readonly [key: string, date: string, creator: string, note: string, center?: string];

// Observations refer to this exact ordered snapshot. Never associate an old
// capture with a different property after an index refresh.
const snapshot = "ff1c291ac378d54ae1e213a2087f7c5bac03bfca7647766b062cd9d8bb6fcca9";
export const review = new Map<string, Observation>([
  ["Phoenix 2", ["929502897837264", "Dec 2019", "drkludge", "Roadside wall fills the frame."]],
  ["Phoenix 3", ["170830171595117", "Jan 2017", "drkludge", "Gate and driveway at a complex."]],
  ["Phoenix 6", ["176376224352357", "Aug 2016", "drkludge", "Road between walls and power lines."]],
  ["Scottsdale 2", ["1122337921598645", "Jul 2016", "drkludge", "Tree-lined road."]],
  ["Scottsdale 5", ["1192693744537337", "Jan 2019", "lvl5", "Major road lined with trees."]],
  [
    "Scottsdale 6",
    [
      "1183983937004050",
      "Nov 2025",
      "mycota",
      "Residential block with houses on both sides.",
      "x=0.49286136623359544&y=0.678756475332193",
    ],
  ],
  [
    "Scottsdale 8",
    ["2542125966095244", "Feb 2018", "drkludge", "Garage with strong glare. Address unverified."],
  ],
  ["Scottsdale 10", ["1846872958808466", "Jan 2019", "lvl5", "Freeway beside a sound barrier."]],
]);

export function matchesReview(sites: Site[]) {
  const fingerprint = createHash("sha256")
    .update(JSON.stringify(sites.map((s) => [s.city, s.latitude, s.longitude])))
    .digest("hex");
  return fingerprint === snapshot;
}

export async function loadSample() {
  const db = openLocalDatabase();
  try {
    const { rows } = await db.$client.query<Site & { propertyId: string }>(
      `WITH ordered AS (
 SELECT p.id AS "propertyId",p.city,p.latitude,p.longitude,
 row_number() OVER (PARTITION BY p.city ORDER BY md5('homematch-mapillary-v1:'||s.external_id),p.id)::int AS sample
 FROM properties p JOIN property_sources s ON s.property_id=p.id AND s.provider='rentcast'
 WHERE p.state='AZ' AND p.city IN ('Phoenix','Scottsdale')
 AND EXISTS (SELECT 1 FROM listings l WHERE l.property_id=p.id AND l.status='active' AND l.listing_type='sale')
) SELECT * FROM ordered WHERE sample<=$1 ORDER BY city,sample`,
      [10],
    );
    if (!rows.length) throw new Error("No indexed Arizona sales available.");
    return rows;
  } finally {
    await db.$client.end();
  }
}
