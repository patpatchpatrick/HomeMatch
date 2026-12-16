import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import assert from "node:assert/strict";

const url = new URL(process.argv[2] ?? "https://homematch.scapegoatsports.com/mcp");
const checkStreet = process.env.CHECK_STREET === "1";
const client = new Client({ name: "homematch-staging-check", version: "1.0.0" });
async function call(name, args = {}) {
  const result = await client.callTool({ name, arguments: args });
  assert.ok(!result.isError && result.structuredContent, name + " failed");
  return result.structuredContent;
}
try {
  const health = await fetch(new URL("/health", url), { redirect: "error" });
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, "ok");
  for (const path of ["/", "/admin", "/street/invalid"]) {
    assert.equal((await fetch(new URL(path, url), { redirect: "manual" })).status, 404);
  }
  assert.equal((await fetch(url, { headers: { Origin: "https://example.com" } })).status, 403);
  await client.connect(new StreamableHTTPClientTransport(url));
  const { tools } = await client.listTools();
  const { resources } = await client.listResources();
  const icon = new URL("/icon.png", url);
  for (const entry of [client.getServerVersion(), ...tools, ...resources]) {
    assert.equal(entry.icons[0].src, icon.href);
    assert.equal(entry.icons[0].mimeType, "image/png");
  }
  const png = await fetch(icon, { redirect: "error" });
  assert.equal(png.status, 200);
  assert.equal(png.headers.get("content-type"), "image/png");
  const bytes = Buffer.from(await png.arrayBuffer());
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [64, 64]);
  const favicon = await fetch(new URL("/favicon.ico", url), { redirect: "error" });
  assert.deepEqual(Buffer.from(await favicon.arrayBuffer()), bytes);
  console.log("Hosted PNG and favicon verified for server, tools and resources.");
  assert.equal(tools.length, 5);
  assert.ok(tools.every((t) => t.annotations?.readOnlyHint));
  assert.equal((await call("check_connection")).connected, true);
  for (const tool of tools) {
    const uri = tool._meta?.ui?.resourceUri;
    if (uri) {
      const { contents } = await client.readResource({ uri });
      assert.ok(contents[0]?.text?.includes("<script>"));
      if (checkStreet && tool.name === "search_homes") {
        assert.ok(contents[0]._meta?.ui?.csp?.frameDomains?.includes(url.origin));
        assert.ok(contents[0].text.includes('data-street="' + url.origin + '"'));
      }
    }
  }
  const coverage = await call("get_coverage");
  console.log(
    "Coverage",
    coverage.markets.map((m) => [m.city, m.dataset, m.count]),
  );
  const cities = [{ city: "Tempe", state: "AZ" }];
  const search = await client.callTool({
    name: "search_homes",
    arguments: {
      cities,
      minBedrooms: 3,
      maxPrice: 650000,
      nearby: [{ category: "park", maxMiles: 0.5, importance: "high" }],
    },
  });
  const result = search.structuredContent;
  assert.ok(!search.isError && result);
  assert.ok(result.homes.length >= 3);
  if (checkStreet) {
    const tickets = search._meta?.streetTickets;
    assert.ok(result.homes.every((h) => tickets?.[h.propertyId]));
    const id = result.homes[0].propertyId;
    const endpoint = new URL("/street/" + id + "/" + tickets[id], url);
    for (const [query, mode] of [
      ["", "streetview"],
      ["?view=map", "view"],
    ]) {
      endpoint.search = query;
      const frame = await fetch(endpoint, { redirect: "manual" });
      assert.equal(frame.status, 200);
      assert.ok(frame.headers.get("cache-control")?.includes("no-store"));
      // Never log the frame, signed URL or browser key. No Google fetch here.
      assert.ok((await frame.text()).includes("https://www.google.com/maps/embed/v1/" + mode + "?"));
    }
    console.log("Signed street and satellite frames verified.");
  }
  assert.ok(
    result.homes.every((h) => !h.sample && h.city === "Tempe" && h.bedrooms >= 3 && h.price <= 650000),
  );
  const pair = [result.homes[0], result.homes[2]];
  const propertyIds = pair.map((h) => h.propertyId);
  const detail = await call("get_home_details", { propertyId: propertyIds[0] });
  assert.equal(detail.home.listingId, pair[0].listingId);
  const summary = await call("compare_homes", { criteria: result.criteria, propertyIds });
  assert.deepEqual(
    summary.homes.map((h) => [h.propertyId, h.score]),
    pair.map((h) => [h.propertyId, h.score]),
  );
  console.log("Tempe", result.total, summary.takeaway);
  const austin = await call("search_homes", { cities: [{ city: "Austin", state: "TX" }], minBedrooms: 3 });
  assert.ok(austin.disclosure && austin.homes.length && austin.homes.every((h) => h.sample));
  const missing = await call("search_homes", { cities: [{ city: "Mesa", state: "AZ" }] });
  assert.equal(missing.status, "uncovered");
  console.log("All five tools, widget resources, coverage and route checks passed.");
} finally {
  await client.close();
}
