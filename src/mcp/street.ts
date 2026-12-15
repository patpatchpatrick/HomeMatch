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
export async function streetPage(search: SearchService, propertyId: string, radius: 50 | 150 = 50) {
  const key = process.env.GOOGLE_MAPS_EMBED_BROWSER_KEY;
  if (!key || !streetOrigin() || !z.uuid().safeParse(propertyId).success) return;
  const home = await search.details(propertyId);
  if (!home) return;
  const src = new URL("https://www.google.com/maps/embed/v1/streetview");
  src.search = new URLSearchParams({
    key,
    location: home.latitude + "," + home.longitude,
    radius: String(radius),
    source: "outdoor",
  }).toString();
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Nearby street</title><style>body{margin:0}iframe{border:0;width:100%;height:100vh;display:block}</style><iframe title="Google Street View" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="${src.href.replaceAll("&", "&amp;")}"></iframe></html>`;
}
