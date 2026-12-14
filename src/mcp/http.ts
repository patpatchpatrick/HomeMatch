import { createServer } from "node:http";
import {
  localhostHostValidation, localhostOriginValidation, NodeStreamableHTTPServerTransport,
} from "@modelcontextprotocol/node";
import { createMcpServer } from "./server.js";

export function createHttpServer() {
  const validHost = localhostHostValidation();
  const validOrigin = localhostOriginValidation();
  return createServer({ requestTimeout: 15_000 }, async (req, res) => {
    if (!validHost(req, res) || !validOrigin(req, res)) return;
    const path = req.url?.split("?")[0];
    if (path !== "/health" && path !== "/mcp") {
      res.writeHead(404).end();
      return;
    }
    const method = path === "/health" ? "GET" : "POST";
    if (req.method !== method) {
      res.writeHead(405, { Allow: method }).end();
      return;
    }
    if (path === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" }).end('{"status":"ok"}');
      return;
    }

    try {
      const server = createMcpServer();
      const transport = new NodeStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
      res.once("close", () => void server.close().catch(() => console.error("MCP close failed")));
      await server.connect(transport);
      await transport.handleRequest(req, res);
    } catch {
      console.error("MCP request failed");
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
}
