import type { Pool } from "pg";
import { snapshot } from "../providers/property-records.js";

// Only permit exact units. Never change listing price, status or observation time.
export async function applyRecords(pool: Pool, raw: unknown) {
  const data = snapshot.parse(raw);
  const result = await pool.query(
    `
    WITH incoming AS (
      SELECT * FROM jsonb_to_recordset($1::jsonb) AS r(id text,"addressLine1" text,"addressLine2" text,city text,state text,"zipCode" text,features jsonb)
    )
    UPDATE properties p SET updated_at=now(),features=coalesce(p.features,'{}'::jsonb) ||
      jsonb_build_object('record',jsonb_build_object('source','rentcast','observedAt',$2::text) || coalesce(r.features,'{}'::jsonb))
    FROM incoming r JOIN property_sources s ON s.external_id=r.id AND s.provider='rentcast'
    WHERE p.id=s.property_id AND lower(p.address_line_1)=lower(r."addressLine1")
      AND lower(coalesce(p.address_line_2,''))=lower(coalesce(r."addressLine2",''))
      AND lower(p.city)=lower(r.city) AND p.state=r.state AND p.zip_code=r."zipCode"
      AND coalesce((p.features#>>'{record,observedAt}')::timestamptz,'-infinity') < $2::text::timestamptz
    RETURNING p.features->'record' AS facts`,
    [JSON.stringify(data.records), data.observedAt],
  );
  return {
    received: data.received,
    valid: data.records.length,
    updated: result.rowCount ?? 0,
    fields: Object.fromEntries(
      ["pool", "garage", "garageSpaces", "cooling"].map((field) => {
        const values = result.rows.map((r) => r.facts[field]);
        return [
          field,
          {
            known: values.filter((x) => x != null).length,
            positive: values.filter((x) => x === true || (typeof x === "number" && x > 0)).length,
          },
        ];
      }),
    ),
  };
}
