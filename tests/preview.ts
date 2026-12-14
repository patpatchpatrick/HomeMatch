import { once } from "node:events";
import { isolatedDatabase } from "./database.js";
import { ingest } from "../src/ingestion/ingest.js";
import type { SaleProvider } from "../src/providers/contracts.js";
import { createHttpServer } from "../src/mcp/http.js";
import { SearchService } from "../src/search/service.js";
import { PostgresSearchBackend } from "../src/search/postgres.js";

const sample: SaleProvider = {
  id: "synthetic-fixtures",
  capabilities: { activeSales: true, pageSize: 10 },
  async fetchPage({ market }) {
    const phoenix = market.city === "Phoenix";
    const records = [0, 1, 2, 3, 4].map((i) => {
      const id = `${market.city}-${i + 1}`;
      return {
        propertyExternalId: id,
        listingExternalId: id,
        price: (phoenix ? 465000 : 540000) + i * 37500,
        hoaFee: i % 2 ? 75 : null,
        listedAt: null,
        providerLastSeen: null,
        home: {
          ...market,
          formattedAddress: `Sample ${i + 1} · ${market.city}, AZ`,
          addressLine1: `Fixture ${i + 1}`,
          addressLine2: null,
          zipCode: phoenix ? "85001" : "85251",
          latitude: phoenix ? 33.45 : 33.49,
          longitude: phoenix ? -112.07 : -111.92,
          propertyType: "Single Family" as const,
          bedrooms: i % 2 ? 4 : 3,
          bathrooms: i % 2 ? 2.5 : 2,
          squareFootage: 1575 + i * 140,
          yearBuilt: 1985 + i * 9,
          lotSize: i === 0 ? null : i % 2 ? 5500 : 8500,
        },
      };
    });
    return { records, received: records.length, nextOffset: null };
  },
};

const { init, pool, close } = isolatedDatabase();
const server = createHttpServer(new SearchService(new PostgresSearchBackend(pool)), true);
try {
  await init();
  for (const city of ["Phoenix", "Scottsdale"]) {
    await ingest(pool, sample, {
      market: { city, state: "AZ" },
      pages: 1,
      retries: 0,
      offset: 0,
      budget: { periodStart: new Date(0), limit: 2 },
    });
  }
  server.listen(3101, "127.0.0.1");
  await once(server, "listening");
  console.log("Synthetic fixtures only at http://127.0.0.1:3101");
  process.once("SIGINT", () => server.close());
  process.once("SIGTERM", () => server.close());
  await once(server, "close");
} finally {
  await close();
}
