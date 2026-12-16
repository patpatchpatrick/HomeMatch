import "dotenv/config";
import { parseArgs } from "node:util";
import { z } from "zod";
import { openLocalDatabase } from "../../db/client.js";
import { FeedError } from "../../providers/contracts.js";
import { RentCast, saleUrl } from "../../providers/rentcast.js";
import { BudgetExceeded } from "../budget.js";
import { ingest } from "../ingest.js";

async function run() {
  const { values } = parseArgs({
    options: {
      market: { type: "string" },
      city: { type: "string" },
      state: { type: "string", default: "AZ" },
      pages: { type: "string", default: "1" },
      offset: { type: "string", default: "0" },
      retries: { type: "string", default: "0" },
      live: { type: "boolean" },
      "dry-run": { type: "boolean" },
    },
  });
  const city = (values.market ?? values.city)?.trim().toLowerCase();
  if (!city || !/^[a-z][a-z -]{0,60}$/.test(city)) throw new Error("Specify a market");
  const market = {
    city: city.replace(/\b[a-z]/g, (c) => c.toUpperCase()),
    state: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .parse(values.state?.toUpperCase()),
  };
  const pages = z.coerce.number().int().min(1).max(10).parse(values.pages);
  const offset = z.coerce.number().int().min(0).max(50000).parse(values.offset);
  const retries = z.coerce.number().int().min(0).max(2).parse(values.retries);
  const provider = new RentCast(process.env.RENTCAST_API_KEY ?? "");
  const limit = provider.capabilities.pageSize;
  if (!values.live || values["dry-run"]) {
    console.log(
      JSON.stringify({
        dryRun: true,
        maxAttempts: pages * (1 + retries),
        requests: Array.from({ length: pages }, (_, i) =>
          saleUrl({ market, limit, offset: offset + i * limit }),
        ),
      }),
    );
    return;
  }
  if (!process.env.RENTCAST_API_KEY) throw new FeedError("Missing API key");
  const budget = {
    limit: z.coerce
      .number()
      .int()
      .min(0)
      .max(30)
      .parse(process.env.RENTCAST_REQUEST_BUDGET ?? 30),
    periodStart: new Date(z.iso.date().parse(process.env.RENTCAST_PERIOD_START ?? "2000-01-01")),
  };
  const db = openLocalDatabase();
  try {
    console.log(
      JSON.stringify(await ingest(db.$client, provider, { market, pages, offset, retries, budget })),
    );
  } finally {
    await db.$client.end();
  }
}
run().catch((error) => {
  const message =
    error instanceof FeedError || error instanceof BudgetExceeded
      ? error.message
      : "Check arguments, environment and local database";
  console.error(JSON.stringify({ error: message }));
  process.exitCode = 1;
});
