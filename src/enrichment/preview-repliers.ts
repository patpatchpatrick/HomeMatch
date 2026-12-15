import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { parseRepliersSample, samples } from "../providers/repliers-sample.js";

const file = "data/experiments/repliers-austin.json";
async function download() {
  await import("dotenv/config");
  const key = process.env.REPLIERS_API_KEY;
  if (!key) throw new Error("Missing sample credentials");
  const { openLocalDatabase } = await import("../db/client.js");
  const db = openLocalDatabase();
  try {
    const usage = await db.$client
      .query(`INSERT INTO provider_api_usage(provider,period_start,requests_attempted)
    VALUES('repliers-sample','2000-01-01',1)
    ON CONFLICT(provider,period_start) DO UPDATE SET requests_attempted=provider_api_usage.requests_attempted+1
    WHERE provider_api_usage.requests_attempted<6 RETURNING requests_attempted`);
    if (!usage.rowCount) throw new Error("Sample allowance exhausted");
  } finally {
    await db.$client.end();
  }
  const url = new URL("https://api.repliers.io/listings");
  url.search = new URLSearchParams({
    status: "A",
    type: "sale",
    class: "residential",
    city: "Austin",
    state: "TX",
    resultsPerPage: "20",
    fields: "address.city,address.state,listPrice,details,images,rooms",
  }).toString();
  const response = await fetch(url, {
    headers: { "REPLIERS-API-KEY": key, Accept: "application/json" },
    signal: AbortSignal.timeout(20000),
    redirect: "error",
  });
  if (!response.ok) throw new Error("Could not read Repliers");
  const data = parseRepliersSample(await response.json());
  await mkdir("data/experiments", { recursive: true });
  const temp = file + "." + process.pid + ".tmp";
  await writeFile(temp, JSON.stringify(data), { mode: 0o600, flag: "wx" });
  await rename(temp, file);
  console.log("Saved", data.length, "Repliers examples. No listings added to search.");
}

async function run() {
  if (process.argv.length === 3 && process.argv[2] === "--download") return download();
  if (process.argv.length > 2) throw new Error("Invalid arguments");
  const data = samples.parse(JSON.parse(await readFile(file, "utf8")));
  const html = await readFile("src/enrichment/repliers-preview.html", "utf8");
  const host = "127.0.0.1",
    port = 3103;
  createServer((req, res) => {
    if (
      req.method !== "GET" ||
      req.headers.host !== `${host}:${port}` ||
      !["/", "/samples.json"].includes(req.url ?? "")
    ) {
      res.writeHead(404).end();
      return;
    }
    const json = req.url === "/samples.json";
    res.writeHead(200, {
      "Content-Type": (json ? "application/json" : "text/html") + "; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; connect-src 'self'; img-src https://cdn.repliers.io; style-src 'unsafe-inline'; script-src 'unsafe-inline'",
    });
    res.end(json ? JSON.stringify(data) : html);
  }).listen(port, host, () =>
    console.log(`Repliers sample gallery at http://${host}:${port}/ · Images load from Repliers CDN.`),
  );
}
run().catch(() => {
  console.error(
    "Check the local Repliers sample, test key, six-attempt pilot budget and database. Use --download only for an authorized sample request.",
  );
  process.exitCode = 1;
});
