import "dotenv/config";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { openLocalDatabase } from "../db/client.js";
import { fetchMaricopa } from "../providers/epa.js";
import { indexWalkability } from "../ingestion/walkability.js";

const file = "data/experiments/epa-maricopa.json";
async function run() {
  if (process.argv[2] === "--download" && process.argv.length === 3) {
    const snapshot = await fetchMaricopa();
    await mkdir("data/experiments", { recursive: true });
    const temp = file + "." + process.pid + ".tmp";
    await writeFile(temp, JSON.stringify(snapshot), { flag: "wx" });
    await rename(temp, file);
    console.log("Saved", snapshot.count, "Maricopa block groups to", file);
    return;
  }
  if (process.argv.length > 2) throw new Error("Use --download or no arguments");
  const db = openLocalDatabase();
  try {
    console.table(await indexWalkability(db.$client, JSON.parse(await readFile(file, "utf8"))));
  } finally {
    await db.$client.end();
  }
}
run().catch((e) => {
  console.error(e instanceof Error ? e.message.slice(0, 500) : "Walkability import failed");
  process.exitCode = 1;
});
