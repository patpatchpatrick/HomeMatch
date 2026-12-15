import type { SearchService } from "../search/service.js";
import { streetPage } from "./street.js";
import { renderWidget } from "./search.js";
import { createServer } from "node:http";
import {
  localhostHostValidation,
  localhostOriginValidation,
  NodeStreamableHTTPServerTransport,
} from "@modelcontextprotocol/node";
import { createMcpServer } from "./server.js";

export function createHttpServer(search?: SearchService, fixtures = false) {
  const validHost = localhostHostValidation();
  const validOrigin = localhostOriginValidation();
  return createServer({ requestTimeout: 15_000 }, async (req, res) => {
    if (!validHost(req, res) || !validOrigin(req, res)) return;
    const path = req.url?.split("?")[0];
    if (search && path === "/" && req.method === "GET") {
      res
        .writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Frame-Options": "DENY",
        })
        .end(renderWidget(true, fixtures));
      return;
    }
    if (search && !fixtures && req.method === "GET" && path?.startsWith("/street/")) {
      try {
        const wider = new URL(req.url ?? "/", "http://localhost").searchParams.get("radius") === "150";
        const html = await streetPage(search, path.slice("/street/".length), wider ? 150 : 50);
        if (!html) return void res.writeHead(404).end();
        res
          .writeHead(200, {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Content-Security-Policy":
              "default-src 'none'; frame-src https://www.google.com; style-src 'unsafe-inline'; base-uri 'none'",
          })
          .end(html);
      } catch {
        res.writeHead(503).end();
      }
      return;
    }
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
      const server = createMcpServer(search, fixtures);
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
