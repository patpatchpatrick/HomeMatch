import { regions, type Region } from "../domain/regions.js";
import type { Pool } from "pg";
import { areaSnapshot } from "../providers/epa.js";

export async function indexWalkability(pool: Pool, raw: unknown, region: Region = "maricopa") {
  const snapshot = areaSnapshot.parse(raw);
  if (snapshot.features.some((f) => !regions[region].counties.includes(f.properties.GEOID20.slice(0, 5))))
    throw new Error("Wrong EPA region");
  const { state, cities } = regions[region];
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query(
      `CREATE TEMP TABLE groups_epa ON COMMIT DROP AS
    SELECT properties->>'GEOID20' AS geoid,(properties->>'NatWalkInd')::float8 AS score,
      ST_GeomFromGeoJSON(geometry) AS geom
    FROM jsonb_to_recordset($1::jsonb) r(properties jsonb,geometry jsonb)`,
      [JSON.stringify(snapshot.features)],
    );
    const invalid = await db.query("SELECT count(*)::int AS n FROM groups_epa WHERE NOT ST_IsValid(geom)");
    if (invalid.rows[0].n) throw new Error("Invalid block group geometries: " + invalid.rows[0].n);
    await db.query("CREATE INDEX ON groups_epa USING gist(geom)");
    await db.query("ANALYZE groups_epa");
    // An address exactly on a shared edge may have multiple candidates. Never pick one arbitrarily.
    const result = await db.query(
      `
    WITH matches AS MATERIALIZED (
      SELECT p.id,p.city,count(g.geoid) AS hits,min(g.geoid) AS geoid,min(g.score) AS score
      FROM properties p LEFT JOIN groups_epa g ON ST_Covers(g.geom,p.point::geometry)
      WHERE p.state=$2 AND p.city=ANY($3::text[])
      GROUP BY p.id,p.city
    ), saved AS (
      UPDATE properties p SET features=CASE WHEN m.hits=1 AND m.score IS NOT NULL THEN
          coalesce(p.features,'{}'::jsonb)||jsonb_build_object('walkability',jsonb_build_object(
             'source','EPA National Walkability Index','blockGroup',m.geoid,'score',m.score,'retrievedAt',$1::text))
        ELSE p.features-'walkability' END, updated_at=now()
      FROM matches m WHERE p.id=m.id AND
        coalesce((p.features#>>'{walkability,retrievedAt}')::timestamptz,'-infinity') < $1::text::timestamptz
        AND (m.hits=1 AND m.score IS NOT NULL OR p.features?'walkability')
      RETURNING p.id
    )
    SELECT m.city,count(*)::int AS checked,count(*) FILTER(WHERE hits=1 AND score IS NOT NULL)::int AS matched,
       count(*) FILTER(WHERE hits>1)::int AS ambiguous,count(s.id)::int AS changed
    FROM matches m LEFT JOIN saved s USING(id) GROUP BY m.city ORDER BY m.city`,
      [snapshot.retrievedAt, state, cities],
    );
    if (result.rows.length && !result.rows.some((r) => r.matched > 0))
      throw new Error("No matching block groups");
    await db.query("COMMIT");
    return result.rows;
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}
