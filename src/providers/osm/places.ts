import { z } from "zod";
import { parseParkSample } from "./parks.js";

const point = z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) });
const element = z
  .object({
    type: z.enum(["node", "way", "relation"]),
    id: z.int().positive(),
    tags: z.record(z.string(), z.string()),
    center: point.optional(),
  })
  .extend(point.partial().shape);
const response = z.object({
  osm3s: z.object({ timestamp_osm_base: z.iso.datetime() }),
  remark: z.never().optional(),
  elements: z.array(element).max(15000),
});

export function parsePlaces(raw: unknown) {
  const page = response.parse(raw);
  return page.elements.flatMap((e) => {
    const t = e.tags;
    const coords = point.safeParse(e.type === "node" ? e : e.center);
    if (
      !coords.success ||
      !t.name?.trim() ||
      t.name.length > 120 ||
      t.disused === "yes" ||
      t.ownership === "private" ||
      (t.access && !["yes", "permissive", "customers"].includes(t.access))
    )
      return [];
    const category =
      t.shop === "supermarket"
        ? "grocery"
        : t.highway === "trailhead"
          ? "trailhead"
          : t.amenity === "cafe" || t.amenity === "restaurant"
            ? t.amenity
            : null;
    if (!category) return [];
    return [
      {
        id: e.type + "/" + e.id,
        name: t.name.trim(),
        category,
        asof: page.osm3s.timestamp_osm_base,
        geometry: { type: "Point", coordinates: [coords.data.lon, coords.data.lat] },
      },
    ];
  });
}
export function parkAreas(raw: unknown) {
  const sample = parseParkSample(raw);
  return sample.parks.map((p) => ({
    id: p.id,
    name: p.name.slice(0, 120),
    category: "park",
    asof: sample.asOf,
    geometry: p.polygon,
  }));
}
