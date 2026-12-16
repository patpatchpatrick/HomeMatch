import { regions, type Region } from "../domain/regions.js";
import type { Pool } from "pg";
import { parsePlaces, parkAreas } from "../providers/osm/places.js";

// One regional offline job. Measure parks to their outlines before reducing
// the amenity catalog to representative points. No routes or opening claims.
export async function indexPlaces(pool: Pool, parks: unknown, places?: unknown, region: Region = "maricopa") {
  const areas = parkAreas(parks);
  const points = places === undefined ? [] : parsePlaces(places);
  if (!areas.length || (places !== undefined && !points.length)) throw new Error("Empty source");
  const { state, cities } = regions[region];
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query(
      `CREATE TEMP TABLE incoming_places ON COMMIT DROP AS
    SELECT id,name,category,asof,geom::geography AS area,ST_PointOnSurface(geom) AS pin
    FROM (SELECT id,name,category,asof,ST_GeomFromGeoJSON(geometry) AS geom
      FROM jsonb_to_recordset($1::jsonb) r(id text,name text,category text,asof timestamptz,geometry jsonb)) s
    WHERE ST_IsValid(geom)`,
      [JSON.stringify([...areas, ...points])],
    );
    const outside = await db.query(
      `SELECT 1 FROM incoming_places WHERE
      NOT ST_Intersects(pin, ST_MakeEnvelope($1,$2,$3,$4,4326)) LIMIT 1`,
      regions[region].bounds,
    );
    if (outside.rowCount) throw new Error("Wrong OSM region");
    await db.query("CREATE INDEX ON incoming_places USING gist(area)");
    await db.query("ANALYZE incoming_places");
    const counts = await db.query("SELECT category,count(*)::int FROM incoming_places GROUP BY category");
    if (!counts.rows.some((c) => c.category === "park")) throw new Error("No valid park geometry");
    const stale = await db.query(`SELECT 1 FROM amenities a JOIN incoming_places p
    ON a.provider='osm' AND a.external_id=p.id WHERE a.last_synced_at>p.asof LIMIT 1`);
    if (stale.rowCount) throw new Error("Refusing to replace a newer regional extract");
    await db.query(`INSERT INTO amenities(provider,external_id,name,category,latitude,longitude,last_synced_at)
    SELECT 'osm',id,name,category,ST_Y(pin),ST_X(pin),asof FROM incoming_places
    ON CONFLICT(provider,external_id) DO UPDATE SET name=excluded.name,category=excluded.category,
    latitude=excluded.latitude,longitude=excluded.longitude,last_synced_at=excluded.last_synced_at
    WHERE amenities.last_synced_at<=excluded.last_synced_at`);
    const result = await db.query(
      `
   WITH closest AS (
    SELECT DISTINCT ON (p.id,a.category) p.id,a.category,a.name,a.id AS osm_id,a.asof,
      ST_Distance(p.point,a.area)/1609.344 AS miles
    FROM properties p JOIN incoming_places a ON ST_DWithin(p.point,a.area,3218.688)
    WHERE p.state=$2 AND p.city=ANY($3::text[])
    ORDER BY p.id,a.category,miles,a.id
   ), matches AS (
    SELECT id,jsonb_object_agg(category,jsonb_build_object('name',name,'miles',miles,'osmId',osm_id,'asOf',asof)) AS places
    FROM closest GROUP BY id
   )
   UPDATE properties p SET features=coalesce(p.features,'{}'::jsonb) ||
     jsonb_build_object('nearby', (coalesce(p.features->'nearby','{}'::jsonb) - $1::text[]) || coalesce(m.places,'{}'::jsonb)),
     updated_at=now()
   FROM properties h LEFT JOIN matches m ON m.id=h.id
   WHERE p.id=h.id AND p.state=$2 AND p.city=ANY($3::text[])`,
      [counts.rows.map((r) => r.category), state, cities],
    );
    await db.query("COMMIT");
    return { locations: counts.rows, homesChecked: result.rowCount };
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}
