import { expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import { lookupStreet, streetDirection } from "../src/providers/street-view.js";
import { fallbackScriptHash, streetTicket, validStreetTicket, embedPage } from "../src/mcp/street.js";

const home = { latitude: 33, longitude: -112 };
const empty = { status: "ZERO_RESULTS" };
const found = { status: "OK", pano_id: "test:photo", location: { lat: 32.999, lng: -112 } };

it("widens only after a miss, then embeds the panorama facing the property", async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(empty))
    .mockResolvedValueOnce(Response.json(empty))
    .mockResolvedValueOnce(Response.json(found));
  const view = await lookupStreet(home, "server-secret", request);
  expect(
    request.mock.calls.map(([raw]) => {
      const url = new URL(String(raw));
      expect(url.origin + url.pathname).toBe("https://maps.googleapis.com/maps/api/streetview/metadata");
      expect(url.searchParams.get("source")).toBe("outdoor");
      return url.searchParams.get("radius");
    }),
  ).toEqual(["50", "100", "150"]);
  expect(view).toEqual({ status: "found", pano: "test:photo", heading: 0, meters: 111 });
  const frame = embedPage(home, "browser-key", "auto", view);
  expect(frame).toContain("pano=test%3Aphoto");
  expect(frame).toContain("heading=0");
  expect(frame).toContain("Neighborhood preview");
  expect(frame).not.toContain("server-secret");
  expect(streetDirection(home, home)).toEqual({ meters: 0 });
  expect(streetDirection({ ...home, longitude: -111.999 }, home).heading).toBe(270);
});

it("switches to an embedded satellite map after four misses and rejects distant views", async () => {
  const request = vi.fn<typeof fetch>().mockImplementation(async () => Response.json(empty));
  const result = await lookupStreet(home, "test", request);
  expect(request).toHaveBeenCalledTimes(4);
  expect(result.status).toBe("empty");
  const page = embedPage(home, "browser-key", "auto", result);
  expect(page).toContain("/maps/embed/v1/view?");
  expect(page).toContain("maptype=satellite");
  expect(page).toContain("No outdoor panorama");
  expect(
    (
      await lookupStreet(home, "test", async () =>
        Response.json({ ...found, location: { lat: 33.1, lng: -112 } }),
      )
    ).status,
  ).toBe("empty");
});

it("only signals an automatic map fallback with a fixed CSP-approved message", () => {
  const page = embedPage(home, "browser-key", "auto", { status: "empty" });
  const script = page.match(/<script>(.*?)<\/script>/)?.[1] ?? "";
  expect(script).toBe('window.parent.postMessage("homematch:street-empty", "*")');
  expect(fallbackScriptHash).toBe("sha256-" + createHash("sha256").update(script).digest("base64"));
  expect(embedPage(home, "browser-key", "map")).not.toContain("<script>");
  expect(embedPage(home, "browser-key", "auto", { status: "unavailable" })).not.toContain("<script>");
});

it("does not treat missing credentials or provider failure as proof of no coverage", async () => {
  for (const response of [
    Response.json({ status: "REQUEST_DENIED" }),
    Response.json({ status: "OK" }),
    new Response(null, { status: 429 }),
  ]) {
    const request = vi.fn<typeof fetch>().mockResolvedValue(response);
    const result = await lookupStreet(home, "test", request);
    expect(result.status).toBe("unavailable");
    expect(request).toHaveBeenCalledTimes(1);
    expect(embedPage(home, "browser-key", "auto", result)).toContain("radius=150");
  }
  expect(
    await lookupStreet(home, "test", async () => {
      throw new Error("network error");
    }),
  ).toEqual({ status: "unavailable" });
});

it("scopes preview tickets to a single property for two hours", () => {
  const id = randomUUID();
  const now = Date.now();
  const ticket = streetTicket(id, now);
  expect(validStreetTicket(id, ticket, now)).toBe(true);
  expect(validStreetTicket(randomUUID(), ticket, now)).toBe(false);
  expect(validStreetTicket(id, ticket + "x", now)).toBe(false);
  expect(validStreetTicket(id, ticket, now + 7200000)).toBe(false);
});
