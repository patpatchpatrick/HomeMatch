import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { loadSample, matchesReview, review, type Site } from "./imagery-sample.js";

function report(sites: Site[]) {
  const reviewed = matchesReview(sites);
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

const rows = await loadSample();
await mkdir("data/experiments", { recursive: true });
const file = "data/experiments/mapillary-review.html";
await writeFile(file, report(rows), { mode: 0o600 });
console.log(`Wrote ${rows.length} local map comparisons to ${file}`);
