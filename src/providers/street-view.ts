import { z } from "zod";
import type { Coordinates } from "../domain/property.js";

// Only the metadata endpoint is allowed here. The static image endpoint is billable.
const endpoint = "https://maps.googleapis.com/maps/api/streetview/metadata";
const metadata = z.object({
  status: z.literal("OK"),
  pano_id: z.string().min(1).max(512),
  location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
});
export type StreetLookup =
  { status: "found"; pano: string; meters: number; heading?: number } | { status: "empty" | "unavailable" };

// Local tangent plane at the camera. Only used for nearby points (<= 250 m).
export function streetDirection(camera: Coordinates, home: Coordinates) {
  const rad = Math.PI / 180;
  const north = (home.latitude - camera.latitude) * rad;
  const east =
    (((home.longitude - camera.longitude + 540) % 360) - 180) * rad * Math.cos(camera.latitude * rad);
  const distance = Math.hypot(north, east) * 6371000;
  const heading = (Math.round(Math.atan2(east, north) / rad) + 360) % 360;
  return { meters: Math.round(distance), ...(distance >= 1 ? { heading } : {}) };
}

export async function lookupStreet(home: Coordinates, key: string, request = fetch): Promise<StreetLookup> {
  const signal = AbortSignal.timeout(5000);
  try {
    for (const radius of [50, 100, 150, 250]) {
      const url = new URL(endpoint);
      url.search = new URLSearchParams({
        location: home.latitude + "," + home.longitude,
        source: "outdoor",
        radius: String(radius),
        key,
      }).toString();
      const response = await request(url, { signal, redirect: "error", cache: "no-store" });
      if (!response.ok) return { status: "unavailable" };
      const body: unknown = await response.json();
      if (z.object({ status: z.literal("ZERO_RESULTS") }).safeParse(body).success) continue;
      const result = metadata.safeParse(body);
      if (!result.success) return { status: "unavailable" };
      const { location, pano_id } = result.data;
      const view = streetDirection({ latitude: location.lat, longitude: location.lng }, home);
      if (view.meters > 250) return { status: "empty" };
      return { status: "found", pano: pano_id, ...view };
    }
    return { status: "empty" };
  } catch {
    // Fetch errors can include the credential-bearing URL. Never relay them.
    return { status: "unavailable" };
  }
}
