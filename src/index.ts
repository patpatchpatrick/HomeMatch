import { openLocalDatabase } from "./db/client.js";
import { SearchService } from "./search/service.js";
import { PostgresSearchBackend } from "./search/postgres.js";
import "dotenv/config";
import { z } from "zod";
import { createHttpServer, createStreetServer } from "./mcp/http.js";

const port = z.coerce
  .number()
  .int()
  .min(1)
  .max(65535)
  .parse(process.env.PORT ?? 3100);
const db = openLocalDatabase();
const search = new SearchService(new PostgresSearchBackend(db.$client));
const server = createHttpServer(search);
const streetPort = z.coerce
  .number()
  .int()
  .min(1)
  .max(65535)
  .optional()
  .parse(process.env.HOMEMATCH_STREET_PORT || undefined);
const frames = streetPort ? createStreetServer(search) : undefined;
if (frames) frames.listen(streetPort, "127.0.0.1");
server.listen(port, "127.0.0.1", () => console.log(`HomeMatch listening on http://127.0.0.1:${port}/mcp`));

function shutdown() {
  frames?.close();
  server.close(() => void db.$client.end());
  setTimeout(() => server.closeAllConnections(), 5000).unref();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
