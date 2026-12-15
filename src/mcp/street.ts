import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Coordinates } from "../domain/property.js";
import { lookupStreet, type StreetLookup } from "../providers/street-view.js";
import { z } from "zod";
import type { SearchService } from "../search/service.js";

// Optional Google Maps Embed browser integration. The public key belongs only
// in the browser frame, never in MCP output, search results or app metadata.
export function streetOrigin() {
  const origin = process.env.HOMEMATCH_STREET_ORIGIN;
  if (!origin || !process.env.GOOGLE_MAPS_EMBED_BROWSER_KEY) return null;
  const url = new URL(origin);
  if (
    url.origin !== origin ||
    !(url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "127.0.0.1"))
  )
    throw new Error("Expected a public HTTPS or loopback origin");
  return origin;
}
// Widget-only, per-property access. Restarting the server invalidates old URLs.
const signingKey = randomBytes(32);
function sign(id: string, expires: number) {
  return createHmac("sha256", signingKey)
    .update(id + "." + expires)
    .digest("base64url");
}
export function streetTicket(id: string, now = Date.now()) {
  const expires = now + 2 * 60 * 60 * 1000;
  return expires + "." + sign(id, expires);
}
export function validStreetTicket(id: string, ticket: string, now = Date.now()) {
  if (!z.uuid().safeParse(id).success || !/^\d{13}\.[a-zA-Z0-9_-]{43}$/.test(ticket)) return false;
  const expires = Number(ticket.slice(0, 13));
  return expires > now && timingSafeEqual(Buffer.from(ticket.slice(14)), Buffer.from(sign(id, expires)));
}

// Only a fixed, non-sensitive signal crosses into the embedding widget.
const fallbackScript = 'window.parent.postMessage("homematch:street-empty", "*")';
export const fallbackScriptHash = "sha256-" + createHash("sha256").update(fallbackScript).digest("base64");

export type StreetMode = "auto" | "map" | 50 | 150 | 250;
export function embedPage(home: Coordinates, key: string, mode: StreetMode, lookup?: StreetLookup) {
  const point = home.latitude + "," + home.longitude;
  const map = mode === "map" || lookup?.status === "empty";
  const src = new URL("https://www.google.com/maps/embed/v1/" + (map ? "view" : "streetview"));
  src.searchParams.set("key", key);
  let caption: string;
  if (map) {
    src.searchParams.set("center", point);
    src.searchParams.set("zoom", "18");
    src.searchParams.set("maptype", "satellite");
    caption =
      lookup?.status === "empty"
        ? "No outdoor panorama found within 250 m. Showing the area."
        : "Satellite map centered on the property";
  } else if (lookup?.status === "found") {
    src.searchParams.set("pano", lookup.pano);
    src.searchParams.set("location", point);
    src.searchParams.set("radius", "250");
    src.searchParams.set("source", "outdoor");
    if (lookup.heading != null) src.searchParams.set("heading", String(lookup.heading));
    caption =
      (lookup.meters > 100 ? "Neighborhood preview" : "Nearby street") +
      " · about " +
      lookup.meters +
      " m from the property";
  } else {
    const radius = mode === "auto" ? 150 : mode;
    src.searchParams.set("location", point);
    src.searchParams.set("radius", String(radius));
    src.searchParams.set("source", "outdoor");
    caption = "Nearby street · searching within " + radius + " m";
  }
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Nearby area</title>
    <style>:root{color-scheme:light dark}body{margin:0;font:12px/1.35 system-ui;height:100dvh;display:flex;flex-direction:column}
    iframe{border:0;width:100%;flex:1;min-height:200px}div{padding:5px 8px}</style>
    <iframe title="${map ? "Google Maps" : "Google Street View"}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="${src.href.replaceAll("&", "&amp;")}"></iframe>
    <div>${caption}</div>${lookup?.status === "empty" ? `<script>${fallbackScript}</script>` : ""}</html>`;
}

export async function streetPage(search: SearchService, propertyId: string, mode: StreetMode = "auto") {
  const key = process.env.GOOGLE_MAPS_EMBED_BROWSER_KEY;
  if (!key || !streetOrigin() || !z.uuid().safeParse(propertyId).success) return;
  const home = await search.details(propertyId);
  if (!home) return;
  const metadataKey = process.env.GOOGLE_STREET_VIEW_METADATA_KEY;
  const result = mode === "auto" && metadataKey ? await lookupStreet(home, metadataKey) : undefined;
  return embedPage(home, key, mode, result);
}
