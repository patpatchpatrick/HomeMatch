import "dotenv/config";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { loadSample, matchesReview } from "./imagery-sample.js";
import { comparison } from "./imagery-options.js";

const sites = await loadSample();
const reviewed = matchesReview(sites);
const embeds: Record<string, unknown> = JSON.parse(
  await readFile("data/experiments/google-embeds.json", "utf8").catch((error) => {
    if (error.code === "ENOENT") return "{}";
    throw error;
  }),
);
const labels = ["Scottsdale 6", "Phoenix 3", "Scottsdale 8"];
const examples = labels.flatMap((label) => {
  const site = sites.find((s) => `${s.city} ${s.sample}` === label);
  return site ? [comparison(site, reviewed, embeds[label])] : [];
});
if (!examples.length) examples.push(comparison(sites[0]!, false, null));

const page = await readFile("src/enrichment/imagery-preview.html", "utf8");
const host = "127.0.0.1";
const port = 3102;
createServer((req, res) => {
  if (
    req.headers.host !== `${host}:${port}` ||
    req.method !== "GET" ||
    !["/", "/examples.json"].includes(req.url ?? "")
  ) {
    res.writeHead(404).end();
    return;
  }
  const json = req.url === "/examples.json";
  res.writeHead(200, {
    "Content-Type": (json ? "application/json" : "text/html") + "; charset=utf-8",
    "Cache-Control": "no-store",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy":
      "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; connect-src 'self'; img-src https://azgeo.az.gov; frame-src https://www.google.com https://www.mapillary.com; style-src 'unsafe-inline'; script-src 'unsafe-inline'",
  });
  res.end(json ? JSON.stringify(examples) : page);
}).listen(port, host, () =>
  console.log(`Open http://${host}:${port}/ · The browser loads previews from Google, Mapillary and AZGeo.`),
);
