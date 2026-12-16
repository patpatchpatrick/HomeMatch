import { austinSample } from "../../domain/regions.js";
import "dotenv/config";
import { parseArgs } from "node:util";
import { z } from "zod";
import { openLocalDatabase } from "../../db/client.js";
import { RepliersAustin } from "../../providers/repliers.js";
import { FeedError } from "../../providers/contracts.js";
import { BudgetExceeded } from "../budget.js";
import { ingest } from "../ingest.js";

async function run() {
  const { values } = parseArgs({
    options: {
      live: { type: "boolean" },
      pages: { type: "string", default: "1" },
      offset: { type: "string", default: "0" },
      "dry-run": { type: "boolean" },
    },
  });
  const pages = z.coerce.number().int().min(1).max(6).parse(values.pages);
  const offset = z.coerce.number().int().min(0).max(500).multipleOf(100).parse(values.offset);
  const market = austinSample;
  if (!values.live || values["dry-run"])
    return console.log({ dryRun: true, market, dataset: "sample", pages, offset, maxAttempts: pages });
  const key = process.env.REPLIERS_API_KEY;
  if (!key) throw new FeedError("Missing Repliers test credentials");
  const db = openLocalDatabase();
  try {
    // The original six exploratory reads, one schema check and six import pages.
    console.log(
      await ingest(db.$client, new RepliersAustin(key), {
        market,
        pages,
        offset,
        retries: 0,
        budget: { periodStart: new Date("2000-01-01"), limit: 13 },
      }),
    );
  } finally {
    await db.$client.end();
  }
}
run().catch((e) => {
  console.error(
    e instanceof BudgetExceeded || e instanceof FeedError
      ? e.message
      : "Check Austin sample arguments or local database",
  );
  process.exitCode = 1;
});
