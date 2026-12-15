import type { SearchService } from "../search/service.js";
import { fallbackScriptHash, streetPage, validStreetTicket } from "./street.js";
import { renderWidget } from "./search.js";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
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
    if (search && !fixtures && path?.startsWith("/street/")) return serveStreet(search, req, res);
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

// The temporary HTTPS tunnel terminates on this listener only. No MCP or preview routes.
export function createStreetServer(search: SearchService) {
  return createServer({ requestTimeout: 10000 }, (req, res) => serveStreet(search, req, res));
}

let windowStart = 0;
let requests = 0;
async function serveStreet(search: SearchService, req: IncomingMessage, res: ServerResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  const match = /^\/street\/([a-fA-F0-9-]{36})\/([\w.-]{57})(?:\?view=(map|50|150|250))?$/.exec(
    req.url ?? "",
  );
  if (req.method !== "GET" || !match || !validStreetTicket(match[1]!, match[2]!)) {
    res.writeHead(404).end("Preview unavailable. Run the search again.");
    return;
  }
  const now = Date.now();
  if (now - windowStart >= 60_000) {
    windowStart = now;
    requests = 0;
  }
  if (++requests > 60) {
    res.writeHead(429, { "Retry-After": "60" }).end("Please try again in a minute.");
    return;
  }
  try {
    const view = match[3];
    const mode =
      view === "map" ? "map" : view === "50" ? 50 : view === "150" ? 150 : view === "250" ? 250 : "auto";
    const html = await streetPage(search, match[1]!, mode);
    if (!html) {
      res.writeHead(404).end("Area preview unavailable.");
      return;
    }
    res
      .writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": `default-src 'none'; frame-src https://www.google.com; script-src '${fallbackScriptHash}'; style-src 'unsafe-inline'; base-uri 'none'`,
        "X-Content-Type-Options": "nosniff",
      })
      .end(html);
  } catch {
    res.writeHead(503).end("Area preview unavailable.");
  }
}
