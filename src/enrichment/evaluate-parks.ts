import "dotenv/config";
import { readFile } from "node:fs/promises";
import { openLocalDatabase } from "../db/client.js";
import { parseParkSample } from "../providers/osm/parks.js";

const path = process.argv[2] ?? "data/experiments/parks.json";
const sample = parseParkSample(JSON.parse(await readFile(path, "utf8")));
if (!sample.parks.length) throw new Error("No usable park outlines in the local extract");

const db = openLocalDatabase();
try {
  // Only the aggregate leaves Postgres. Use the existing indexed home points and
  // measure to park polygons, including zero distance for a point inside the area.
  const result = await db.$client.query(
    `
    WITH shapes AS MATERIALIZED (
      SELECT ST_GeomFromGeoJSON(polygon) AS shape, access
      FROM jsonb_to_recordset($1::jsonb) AS park(polygon jsonb,access text)
    ), parks AS MATERIALIZED (
      SELECT shape::geography AS area, access
      FROM shapes WHERE ST_IsValid(shape)
    ), nearby AS (
      SELECT p.id, min(ST_Distance(p.point,park.area)) AS meters,
        min(ST_Distance(p.point,park.area)) FILTER (WHERE park.access='yes') AS explicit_meters
      FROM parks park JOIN properties p ON ST_DWithin(p.point,park.area,1609.344)
      GROUP BY p.id
    ), homes AS (
      SELECT city, meters, explicit_meters,
        bedrooms>=4 AND property_type<>'Multi-Family' AS spare_room,
        bedrooms>=3 AND EXISTS (
        SELECT 1 FROM listings WHERE property_id=p.id AND listing_type='sale'
          AND status='active' AND price<=650000
      ) AS eligible
      FROM properties p LEFT JOIN nearby ON p.id=nearby.id
      WHERE state='AZ' AND city IN ('Phoenix','Scottsdale') AND EXISTS (
        SELECT 1 FROM listings WHERE property_id=p.id AND listing_type='sale' AND status='active'
      )
    )
    SELECT coalesce(city,'Total') AS city,
      (SELECT count(*) FROM parks) AS valid_shapes,
      (SELECT count(*) FROM parks WHERE access='yes') AS access_yes_shapes,
      count(*) AS homes,
      count(meters) AS within_one_mile,
      count(*) FILTER (WHERE meters<=804.672) AS half_mile,
      count(*) FILTER (WHERE explicit_meters<=804.672) AS half_mile_access_yes,
      count(*) FILTER (WHERE eligible) AS eligible,
      count(*) FILTER (WHERE eligible AND spare_room) AS extra_bed,
      count(*) FILTER (WHERE eligible AND meters<=804.672) AS near_park,
      count(*) FILTER (WHERE eligible AND spare_room AND meters<=804.672) AS both,
      count(*) FILTER (WHERE eligible AND spare_room AND explicit_meters<=804.672) AS both_access_yes
    FROM homes GROUP BY ROLLUP(city) ORDER BY city NULLS LAST
  `,
    [JSON.stringify(sample.parks)],
  );
  console.log(
    `© OpenStreetMap contributors · ODbL · https://www.openstreetmap.org/copyright · ${sample.asOf}`,
  );
  console.log(`${sample.received} outlines received, ${sample.parks.length} passed tag and ring checks.`);
  console.log(
    "Straight-line distances to mapped park areas. Public access and walking routes are unverified.",
  );
  console.log(
    "Eligible = 3+ beds up to $650k. Extra bed = 4+ outside multi-family buildings. Near = within 0.5 mi.",
  );
  console.table(result.rows);
} finally {
  await db.$client.end();
}
