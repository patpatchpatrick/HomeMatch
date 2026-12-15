import "dotenv/config";
import { readFile } from "node:fs/promises";
import { openLocalDatabase } from "../db/client.js";
import { indexPlaces } from "../ingestion/places.js";
const read = async (path: string): Promise<unknown> => JSON.parse(await readFile(path, "utf8"));
const db = openLocalDatabase();
try {
  const summary = await indexPlaces(
    db.$client,
    await read("data/experiments/parks.json"),
    process.argv[2] ? await read(process.argv[2]) : undefined,
  );
  console.log("© OpenStreetMap contributors · ODbL · https://www.openstreetmap.org/copyright");
  console.table(summary.locations);
  console.log("Arizona homes checked", summary.homesChecked);
} finally {
  await db.$client.end();
}
