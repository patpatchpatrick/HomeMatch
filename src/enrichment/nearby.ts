import "dotenv/config";
import { readFile } from "node:fs/promises";
import { openLocalDatabase } from "../db/client.js";
import { indexPlaces } from "../ingestion/index-amenities.js";
const read = async (path: string): Promise<unknown> => JSON.parse(await readFile(path, "utf8"));
const austin = process.argv[2] === "--austin";
const db = openLocalDatabase();
try {
  const summary = await indexPlaces(
    db.$client,
    await read(austin ? "data/experiments/austin-parks.json" : "data/experiments/parks.json"),
    austin
      ? await read("data/experiments/austin-places.json")
      : process.argv[2]
        ? await read(process.argv[2])
        : undefined,
    austin ? "austin" : "maricopa",
  );
  console.log("© OpenStreetMap contributors · ODbL · https://www.openstreetmap.org/copyright");
  console.table(summary.locations);
  console.log("Homes checked", summary.homesChecked);
} finally {
  await db.$client.end();
}
