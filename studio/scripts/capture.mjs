// Optional. Capture the real widget in an isolated MCP Apps host, with external requests blocked.
import { request } from "../src/tempe-request.ts";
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
  const initialArgs = JSON.parse(request);
  async function run(name, args) {
    const response = await client.callTool({ name, arguments: args });
    assert(!response.isError);
    if (name === "search_homes" && args.cities[0].city === "Tempe") {
      const price = args.criteria.find((r) => r.field === "price").value;
      const park = args.criteria.find((r) => r.field === "park").importance;
      assert.equal(
        response.structuredContent.total,
        price === 700000 ? 204 : park === "required" ? 191 : 206,
        "Update the Tempe slide after refreshing the index",
      );
    }
    return response;
  }
  const initial = await run("search_homes", initialArgs);
  assert(
    initial.structuredContent.homes.every(
      (h) => !h.sample && !h.fixture && h.city === "Tempe" && h.price <= 650000 && h.bedrooms >= 3,
    ),
  );
  const page = await browser.newPage({
    viewport: { width: 768, height: 1900 },
    colorScheme: "dark",
    deviceScaleFactor: 1.5,
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // No provider requests, including media. Exercise the gallery failure path.
  await page.route("**/*", (route) => route.abort());
  let context;
  await page.exposeFunction("invoke", ({ name, arguments: args }) => run(name, args));
  await page.exposeFunction("update", (value) => {
    context = value;
  });
  await page.setContent(
    "<style>*{margin:0;border:0}iframe{width:100%;height:100vh}</style><iframe></iframe>",
  );
  await page.evaluate(
    ({ html, initial }) => {
      const frame = document.querySelector("iframe");
      const send = (msg) => frame.contentWindow.postMessage({ jsonrpc: "2.0", ...msg }, "*");
      window.show = (result) => send({ method: "ui/notifications/tool-result", params: result });
      window.addEventListener("message", async ({ data }) => {
        if (data.method === "tools/call") send({ id: data.id, result: await window.invoke(data.params) });
        if (data.method === "ui/update-model-context") {
          await window.update(data.params.structuredContent);
          send({ id: data.id, result: {} });
        }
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
  const card = frame.locator("article").first();
  await card.waitFor({ timeout: 6000 });

  const checkWidth = async () =>
    assert(await frame.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  const button = (name) => frame.getByRole("button", { name, exact: true });
  assert.equal(await card.locator(".gallery").count(), 0);
  await card.locator(".breakdown summary").click();
  await checkWidth();
  await card.screenshot({ path: "assets/result.png" });
  await card.locator(".property-details summary").click();
  await card.locator(".property-details[open]").waitFor();
  await page.setViewportSize({ width: 375, height: 1650 });
  await page.emulateMedia({ colorScheme: "light" });
  await checkWidth();
  await card.locator(".property-details summary").click();
  await frame.getByLabel("Compare home 1", { exact: true }).check();
  await button("Next").click();
  await frame.getByLabel("Compare home 7", { exact: true }).check();
  await button("Compare (2)").click();
  await frame.locator(".comparison").waitFor();
  await checkWidth();
  await button("Back to results").click();
  await button("Narrow search").click();
  await frame.locator('[aria-label="Park"] select').last().selectOption("required");
  await frame.locator('#builder button[type="submit"]').click();
  await frame.getByLabel("Compare home 1", { exact: true }).waitFor();
  assert.equal(await frame.locator(".compare-bar").count(), 0);
  await button("Narrow search").click();
  await frame.locator('[aria-label="Price"] input').fill("700000");
  await frame.locator('#builder button[type="submit"]').click();
  await card.waitFor();
  await page.setViewportSize({ width: 768, height: 1900 });
  await page.emulateMedia({ colorScheme: "dark" });
  await frame.getByLabel("Compare home 1", { exact: true }).check();
  await frame.getByLabel("Compare home 3", { exact: true }).check();
  await button("Compare (2)").click();
  const comparison = frame.locator(".comparison");
  await comparison.waitFor();
  await checkWidth();
  assert.match(await comparison.innerText(), /35,100/);
  assert.match(await comparison.innerText(), /279 sq ft/);
  await comparison.screenshot({ path: "assets/comparison.png" });
  assert.equal(context.criteria.offset, 0);
  assert.deepEqual(
    context.criteria.criteria,
    initialArgs.criteria.map((rule) =>
      rule.field === "price"
        ? { ...rule, value: 700000 }
        : rule.field === "park"
          ? { ...rule, importance: "required" }
          : rule,
    ),
  );
  assert.deepEqual(
    context.visibleHomes.map((h) => h.homeNumber),
    [1, 3],
  );
  assert.deepEqual(
    context.selectedPropertyIds,
    context.visibleHomes.map((h) => h.propertyId),
  );
  console.log("Local Tempe comparison", context.takeaway);
  const sample = await run("search_homes", {
    cities: [{ city: "Austin", state: "TX" }],
    criteria: [{ field: "photos", operator: "eq", value: true, importance: "required" }],
  });
  assert(sample.structuredContent.disclosure);
  await page.evaluate((result) => window.show(result), sample);
  const gallery = frame.locator(".gallery").first();
  await gallery.getByText("Photo unavailable").waitFor();
  await gallery.getByLabel("Next photo").click();
  await gallery.getByText(/^2 \//).waitFor();
  await checkWidth();
  assert.deepEqual(errors, []);
  console.log(
    "Local host checks passed for narrow, light, dark, page selection, refinement, comparison and blocked media.",
  );
} finally {
  await browser.close();
  await client.close();
}
