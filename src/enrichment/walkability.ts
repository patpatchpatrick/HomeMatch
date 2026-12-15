import "dotenv/config";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { openLocalDatabase } from "../db/client.js";
import { fetchRegion } from "../providers/epa.js";
import { indexWalkability } from "../ingestion/walkability.js";

const args = process.argv.slice(2);
const region = args.includes("--austin") ? "austin" : "maricopa";
const file = `data/experiments/epa-${region}.json`;
async function run() {
  if (args.some((a) => !["--austin", "--download"].includes(a)))
    throw new Error("Expected --austin and/or --download");
  if (args.includes("--download")) {
    const snapshot = await fetchRegion(region);
    await mkdir("data/experiments", { recursive: true });
    const temp = file + "." + process.pid + ".tmp";
    await writeFile(temp, JSON.stringify(snapshot), { flag: "wx" });
    await rename(temp, file);
    console.log("Saved", snapshot.count, region, "block groups to", file);
    return;
  }

  const db = openLocalDatabase();
  try {
    console.table(await indexWalkability(db.$client, JSON.parse(await readFile(file, "utf8")), region));
  } finally {
    await db.$client.end();
  }
}
run().catch((e) => {
  console.error(e instanceof Error ? e.message.slice(0, 500) : "Walkability import failed");
  process.exitCode = 1;
});
