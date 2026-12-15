import { regions, type Region } from "../domain/regions.js";
import { z } from "zod";

const endpoint = "https://geodata.epa.gov/arcgis/rest/services/OA/WalkabilityIndex/MapServer/0/query";
const coord = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const polygon = z.array(z.array(coord).min(4)).min(1);
const feature = z.object({
  properties: z.object({
    GEOID20: z.string().regex(/^\d{12}$/),
    NatWalkInd: z.number().min(1).max(20).nullable(),
  }),
  geometry: z.discriminatedUnion("type", [
    z.object({ type: z.literal("Polygon"), coordinates: polygon }),
    z.object({ type: z.literal("MultiPolygon"), coordinates: z.array(polygon).min(1) }),
  ]),
});
const count = z.int().min(1).max(5000);
export const areaSnapshot = z
  .object({
    source: z.literal(endpoint),
    retrievedAt: z.iso.datetime(),
    count,
    features: z.array(feature).max(5000),
  })
  .refine(
    (d) =>
      d.count === d.features.length && new Set(d.features.map((f) => f.properties.GEOID20)).size === d.count,
    "Incomplete or duplicate block groups",
  );

async function query(where: string, params: Record<string, string>) {
  const response = await fetch(endpoint + "?" + new URLSearchParams({ where, ...params }), {
    signal: AbortSignal.timeout(60000),
    redirect: "error",
  });
  if (!response.ok) throw new Error("EPA service returned HTTP " + response.status);
  return response.json();
}

// Download regional counties. No property addresses or coordinates leave the index.
export async function fetchRegion(region: Region) {
  const where = regions[region].counties
    .map((id) => "(STATEFP='" + id.slice(0, 2) + "' AND COUNTYFP='" + id.slice(2) + "')")
    .join(" OR ");
  const total = z.object({ count }).parse(await query(where, { returnCountOnly: "true", f: "json" })).count;
  const features: unknown[] = [];
  while (features.length < total) {
    const page = z.object({ features: z.array(z.unknown()).min(1).max(1000) }).parse(
      await query(where, {
        outFields: "GEOID20,NatWalkInd",
        orderByFields: "OBJECTID",
        resultOffset: String(features.length),
        resultRecordCount: "1000",
        outSR: "4326",
        f: "geojson",
      }),
    );
    features.push(...page.features);
  }
  return areaSnapshot.parse({
    source: endpoint,
    count: total,
    retrievedAt: new Date().toISOString(),
    features,
  });
}
