import { once } from "node:events";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createHttpServer } from "../../src/mcp/http.js";

const server = createHttpServer();
let base: string;

beforeAll(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing TCP address");
  base = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  server.close();
  await once(server, "close");
});

test("serves liveness, rejects unknown routes, unsafe origins and malformed requests", async () => {
  expect(await (await fetch(base + "/health")).json()).toEqual({ status: "ok" });
  expect((await fetch(base + "/admin")).status).toBe(404);
  expect((await fetch(base + "/mcp")).status).toBe(405);
  expect((await fetch(base + "/mcp", { headers: { Origin: "https://example.com" } })).status).toBe(403);
  const response = await fetch(base + "/mcp", {
    method: "POST", body: "{",
    headers: { Accept: "application/json, text/event-stream", "Content-Type": "application/json" },
  });
  expect(response.status).toBe(400);
});

test("an SDK client discovers and calls the read-only tool and fetches its widget", async () => {
  const client = new Client({ name: "homematch-test", version: "1.0.0" });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", base)));
    const { tools } = await client.listTools();
    expect(tools).toMatchObject([{ name: "check_connection", annotations: { readOnlyHint: true } }]);
    const result = await client.callTool({ name: "check_connection", arguments: {} });
    expect(result.structuredContent).toEqual({ connected: true });
    expect(result.content).toMatchObject([{ type: "text", text: expect.stringContaining("connected") }]);
    const { resources } = await client.listResources();
    const uri = resources[0]!.uri;
    expect(tools[0]!._meta).toMatchObject({ ui: { resourceUri: uri } });
    const { contents } = await client.readResource({ uri });
    expect(contents).toMatchObject([{ mimeType: RESOURCE_MIME_TYPE, text: expect.stringContaining("<output>") }]);
  } finally {
    await client.close();
  }
});
