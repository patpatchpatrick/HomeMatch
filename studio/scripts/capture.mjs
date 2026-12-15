// Optional. Capture the real widget in an isolated MCP Apps host, with external requests blocked.
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const port = Number(process.env.DEMO_PORT || 3100);
const client = new Client({ name: "presentation-preview", version: "1" });
await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const tools = (await client.listTools()).tools;
  const search = tools.find((t) => t.name === "search_homes");
  const html = (await client.readResource({ uri: search._meta.ui.resourceUri })).contents[0].text;
  const args = {
    cities: [{ city: "Tempe", state: "AZ" }],
    minBedrooms: 3,
    maxPrice: 650000,
    nearby: [{ category: "park", maxMiles: 0.5, importance: "high" }],
  };
  const run = async (name, args) => {
    const r = await client.callTool({ name, arguments: args });
    assert(
      !r.isError &&
        r.structuredContent.homes.every(
          (h) => !h.sample && h.city === "Tempe" && h.price <= 650000 && h.bedrooms >= 3,
        ),
    );
    return r;
  };
  const initial = await run("search_homes", args);
  const refined = await run("search_homes", {
    ...initial.structuredContent.criteria,
    preferences: [{ field: "bedrooms", target: 4, importance: "medium", proxyFor: "office space" }],
  });
  const { homes, criteria } = refined.structuredContent;
  const pair = await run("compare_homes", {
    criteria,
    propertyIds: [homes[0].propertyId, homes[2].propertyId],
  });
  console.log(
    initial.structuredContent.total,
    homes.slice(0, 3).map((h) => [h.bedrooms, h.price, h.score]),
    pair.structuredContent.takeaway,
  );
  const page = await browser.newPage({
    viewport: { width: 768, height: 1600 },
    colorScheme: "dark",
    deviceScaleFactor: 1.5,
  });
  await page.route("**/*", (route) => route.abort());
  await page.setContent(
    "<style>*{margin:0;border:0}iframe{width:100%;height:100vh}</style><iframe></iframe>",
  );
  await page.evaluate(
    ({ html, initial }) => {
      const frame = document.querySelector("iframe");
      const send = (msg) => frame.contentWindow.postMessage({ jsonrpc: "2.0", ...msg }, "*");
      window.show = (result) => send({ method: "ui/notifications/tool-result", params: result });
      window.addEventListener("message", ({ data }) => {
        if (data.method === "ui/initialize")
          send({
            id: data.id,
            result: {
              protocolVersion: data.params.protocolVersion,
              hostInfo: { name: "preview", version: "1" },
              hostCapabilities: {},
              hostContext: { theme: "dark" },
            },
          });
        if (data.method === "ui/notifications/initialized") window.show(initial);
      });
      frame.srcdoc = html;
    },
    { html, initial },
  );
  const frame = page.frames()[1];
  const capture = async (name, selector) => {
    const el = frame.locator(selector).first();
    await el.waitFor({ timeout: 6000 });
    await el.screenshot({ path: `assets/${name}.png` });
  };
  await capture("result", "article");
  await frame.locator("article").first().locator(".property-details summary").click();
  await capture("details", ".property-details");
  await page.evaluate((r) => window.show(r), refined);
  await frame.getByText("4+ bedrooms", { exact: true }).first().waitFor({ timeout: 5000 });
  await frame.locator(".breakdown > summary").first().click();
  await capture("refined", "article");
  await page.evaluate((r) => window.show(r), pair);
  await capture("comparison", ".compare-table");
} finally {
  await browser.close();
  await client.close();
}
