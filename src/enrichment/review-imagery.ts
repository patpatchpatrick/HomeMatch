import "dotenv/config";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { openLocalDatabase } from "../db/client.js";
import type { Coordinates } from "../domain/property.js";

type Site = Coordinates & { city: "Phoenix" | "Scottsdale"; sample: number };
type Observation = readonly [key: string, date: string, creator: string, note: string];

// Observations refer to this exact ordered snapshot. Never associate an old
// capture with a different property after an index refresh.
const snapshot = "ff1c291ac378d54ae1e213a2087f7c5bac03bfca7647766b062cd9d8bb6fcca9";
const review = new Map<string, Observation>([
  ["Phoenix 2", ["929502897837264", "Dec 2019", "drkludge", "Roadside wall fills the frame."]],
  ["Phoenix 3", ["170830171595117", "Jan 2017", "drkludge", "Gate and driveway at a complex."]],
  ["Phoenix 6", ["176376224352357", "Aug 2016", "drkludge", "Road between walls and power lines."]],
  ["Scottsdale 2", ["1122337921598645", "Jul 2016", "drkludge", "Tree-lined road."]],
  ["Scottsdale 5", ["1192693744537337", "Jan 2019", "lvl5", "Major road lined with trees."]],
  [
    "Scottsdale 6",
    ["1183983937004050", "Nov 2025", "mycota", "Residential block with houses on both sides."],
  ],
  [
    "Scottsdale 8",
    ["2542125966095244", "Feb 2018", "drkludge", "Garage with strong glare. Address unverified."],
  ],
  ["Scottsdale 10", ["1846872958808466", "Jan 2019", "lvl5", "Freeway beside a sound barrier."]],
]);

function report(sites: Site[]) {
  const fingerprint = createHash("sha256")
    .update(JSON.stringify(sites.map((s) => [s.city, s.latitude, s.longitude])))
    .digest("hex");
  const reviewed = fingerprint === snapshot;
  const cards = sites.map(({ city, sample, latitude, longitude }) => {
    const label = `${city} ${sample}`;
    const observed = reviewed && review.get(label);
    const map = `https://www.mapillary.com/app/?lat=${latitude}&amp;lng=${longitude}&amp;z=18`;
    const google = `https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=${latitude}%2C${longitude}`;
    return `<article data-seen="${!!observed}"><h2>${label}</h2>
    <p>${observed ? observed[3] : reviewed ? "No green sequence visible in this view." : "Awaiting review."}</p>
    ${observed ? `<a class="frame" href="https://www.mapillary.com/app/?pKey=${observed[0]}">Open capture ↗</a><small>${observed[1]} · ${observed[2]}</small>` : ""}
    <footer><a href="${map}">Mapillary map ↗</a><a href="${google}">Street View ↗</a></footer></article>`;
  });
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="referrer" content="no-referrer"><base target="_blank">
  <title>HomeMatch · Street imagery review</title>
  <style>
  *{box-sizing:border-box}body{margin:0 auto;padding:32px 5vw;max-width:1260px;background:#f6f7f3;color:#183831;font:16px/1.5 system-ui}
  h1{font:normal clamp(30px,5vw,54px)/1.1 Georgia;letter-spacing:-.03em;margin:18px 0}
  h2{font-size:18px;margin:0}p{max-width:74ch}small{display:block;font-size:13px;color:#50655c}
  section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;margin:24px 0}
  article{background:white;border:1px solid #d5e0da;border-radius:16px;padding:20px;display:flex;flex-direction:column}
  article[data-seen=true]{border-top:4px solid #217557}article p{flex:1;margin:8px 0 15px}
  a{color:#11664d;text-underline-offset:4px}a.frame{font-weight:650;margin-bottom:6px}
  footer{display:flex;gap:16px;flex-wrap:wrap;border-top:1px solid #e3ebe6;padding-top:12px;margin-top:22px;font-size:14px}
  label{display:inline-flex;gap:8px;cursor:pointer;padding-top:8px}body:has(input:checked) article[data-seen=false]{display:none}
  </style><body><b>HomeMatch · Local research</b><h1>Street imagery review</h1>
  <p>${reviewed ? "On December 14, 2026, 8 of 20 map views showed a sequence. We checked one frame per sequence-bearing view. None verified the listing." : "The current sample differs from the reviewed set. Prior observations are hidden."}</p>
  <small>Nearby street context only. Map links share coordinates when opened. Google may show the closest available panorama.</small>
  ${reviewed ? '<label><input type="checkbox" checked> Show reviewed captures only</label>' : ""}
  <section>${cards.join("")}</section><small>Captures open on Mapillary. No images are copied into this report.</small></body></html>`;
}

const db = openLocalDatabase();
try {
  const { rows } = await db.$client.query<Site>(
    `WITH ordered AS (
 SELECT p.city,p.latitude,p.longitude,
 row_number() OVER (PARTITION BY p.city ORDER BY md5('homematch-mapillary-v1:'||s.external_id),p.id)::int AS sample
 FROM properties p JOIN property_sources s ON s.property_id=p.id AND s.provider='rentcast'
 WHERE p.state='AZ' AND p.city IN ('Phoenix','Scottsdale')
 AND EXISTS (SELECT 1 FROM listings l WHERE l.property_id=p.id AND l.status='active' AND l.listing_type='sale')
) SELECT * FROM ordered WHERE sample<=$1 ORDER BY city,sample`,
    [10],
  );
  if (!rows.length) throw new Error("No indexed Arizona sales available.");
  await mkdir("data/experiments", { recursive: true });
  const file = "data/experiments/mapillary-review.html";
  await writeFile(file, report(rows), { mode: 0o600 });
  console.log(`Wrote ${rows.length} local map comparisons to ${file}`);
} finally {
  await db.$client.end();
}
