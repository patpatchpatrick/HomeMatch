import "dotenv/config";
import { z } from "zod";
import { createHttpServer } from "./mcp/http.js";

const port = z.coerce.number().int().min(1).max(65535).parse(process.env.PORT ?? 3100);
const server = createHttpServer();
server.listen(port, "127.0.0.1", () => console.log(`HomeMatch listening on http://127.0.0.1:${port}/mcp`));

function shutdown() {
  server.close();
  setTimeout(() => server.closeAllConnections(), 5000).unref();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
