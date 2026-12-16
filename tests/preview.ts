import { once } from "node:events";
import { isolatedDatabase } from "./database.js";
import { ingest } from "../src/ingestion/ingest.js";
import { fixtures } from "./fixture-provider.js";
import { createHttpServer } from "../src/mcp/http.js";
import { SearchService } from "../src/search/service.js";
import { PostgresSearchBackend } from "../src/search/postgres.js";

const { init, pool, close } = isolatedDatabase();
const server = createHttpServer(new SearchService(new PostgresSearchBackend(pool)), true);
try {
  await init();
  for (const city of ["Phoenix", "Scottsdale"]) {
    await ingest(pool, fixtures, {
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
