import { z } from "zod";

const way = z.object({
  type: z.literal("way"),
  id: z.int().positive(),
  tags: z.record(z.string(), z.string()),
  geometry: z
    .array(
      z.object({
        lat: z.number().min(-90).max(90),
        lon: z.number().min(-180).max(180),
      }),
    )
    .min(4),
});

// Accept a cached Overpass response, never a per-home lookup. Only simple closed ways
// are represented in this pilot. Multipolygons need explicit outer and inner rings.
export function parseParkSample(raw: unknown) {
  const source = z
    .object({
      osm3s: z.object({ timestamp_osm_base: z.iso.datetime() }),
      remark: z.never().optional(),
      elements: z.array(z.unknown()).max(10000),
    })
    .parse(raw);
  const parks = source.elements.flatMap((element) => {
    const result = way.safeParse(element);
    if (!result.success) return [];
    const { id, tags, geometry } = result.data;
    const first = geometry[0]!;
    const last = geometry.at(-1)!;
    if (first.lat !== last.lat || first.lon !== last.lon) return [];
    if (tags.leisure !== "park" || !tags.name?.trim() || tags.area === "no") return [];
    if (tags.access !== undefined && !["yes", "permissive"].includes(tags.access)) return [];
    if (
      tags.ownership === "private" ||
      ["private", "association", "religious"].includes(tags["operator:type"] ?? "")
    )
      return [];
    return [
      {
        id: `way/${id}`,
        name: tags.name.trim(),
        access: tags.access ?? "unknown",
        polygon: { type: "Polygon", coordinates: [geometry.map(({ lon, lat }) => [lon, lat])] },
      },
    ];
  });
  return { asOf: source.osm3s.timestamp_osm_base, received: source.elements.length, parks };
}
