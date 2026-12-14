import { openLocalDatabase } from "./db/client.js";
import { SearchService } from "./search/service.js";
import { PostgresSearchBackend } from "./search/postgres.js";
import "dotenv/config";
import { z } from "zod";
import { createHttpServer } from "./mcp/http.js";

const port = z.coerce
  .number()
  .int()
  .min(1)
  .max(65535)
  .parse(process.env.PORT ?? 3100);
const db = openLocalDatabase();
const server = createHttpServer(new SearchService(new PostgresSearchBackend(db.$client)));
server.listen(port, "127.0.0.1", () => console.log(`HomeMatch listening on http://127.0.0.1:${port}/mcp`));

function shutdown() {
  server.close(() => void db.$client.end());
  setTimeout(() => server.closeAllConnections(), 5000).unref();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
