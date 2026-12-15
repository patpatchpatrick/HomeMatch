import { readFileSync } from "node:fs";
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
    method: "POST",
    body: "{",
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
    expect(contents).toMatchObject([
      { mimeType: RESOURCE_MIME_TYPE, text: expect.stringContaining("<output>") },
    ]);
  } finally {
    await client.close();
  }
});

test("staging advertises the hosted icon and serves only the public PNG to cross-origin clients", async () => {
  const demo = createHttpServer(undefined, false, "127.0.0.1");
  demo.listen(0, "127.0.0.1");
  await once(demo, "listening");
  try {
    const addr = demo.address();
    if (!addr || typeof addr === "string") throw new Error("No listener");
    const url = "http://127.0.0.1:" + addr.port;
    for (const path of ["/icon.png", "/favicon.ico"]) {
      const image = await fetch(url + path, { headers: { Origin: "https://example.com" } });
      expect(image.status).toBe(200);
      expect(image.headers.get("content-type")).toBe("image/png");
      expect(image.headers.get("access-control-allow-origin")).toBe("*");
      const source = readFileSync("widget/assets/HomeMatch-icon.png");
      expect(Buffer.from(await image.arrayBuffer())).toEqual(source);
      const head = await fetch(url + path, { method: "HEAD" });
      expect(head.status).toBe(200);
      expect(head.headers.get("content-length")).toBe(String(source.length));
      expect((await fetch(url + path, { method: "POST" })).status).toBe(405);
    }
    const client = new Client({ name: "demo-icon", version: "1" });
    try {
      await client.connect(new StreamableHTTPClientTransport(new URL(url + "/mcp")));
      const { tools } = await client.listTools();
      const { resources } = await client.listResources();
      for (const item of [client.getServerVersion(), ...tools, ...resources]) {
        expect(item?.icons).toEqual([
          { src: "https://127.0.0.1/icon.png", mimeType: "image/png", sizes: ["64x64"] },
        ]);
      }
    } finally {
      await client.close();
    }
  } finally {
    demo.close();
    await once(demo, "close");
  }
});

test("demo accepts only its configured host, expected origins and bounded MCP traffic", async () => {
  const demo = createHttpServer(undefined, false, "127.0.0.1");
  demo.listen(0, "127.0.0.1");
  await once(demo, "listening");
  try {
    const addr = demo.address();
    if (!addr || typeof addr === "string") throw new Error("No listener");
    const url = "http://127.0.0.1:" + addr.port;
    expect((await fetch(url + "/")).status).toBe(404);
    expect((await fetch(url + "/street/invalid")).status).toBe(404);
    expect((await fetch(url + "/mcp", { headers: { Origin: "https://example.com" } })).status).toBe(403);
    expect((await fetch(url + "/mcp", { headers: { Origin: "https://chatgpt.com" } })).status).toBe(405);
    expect((await fetch(url.replace("127.0.0.1", "localhost") + "/mcp")).status).toBe(403);
    const send = () =>
      fetch(url + "/mcp", { method: "POST", body: "{}", headers: { "Content-Type": "application/json" } });
    for (let i = 0; i < 90; i++) {
      const response = await send();
      expect(response.status).not.toBe(429);
      await response.text();
    }
    expect((await send()).status).toBe(429);
    expect((await fetch(url + "/health")).status).toBe(200);
  } finally {
    demo.close();
    await once(demo, "close");
  }
});
