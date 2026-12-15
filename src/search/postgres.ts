import { weights } from "./contracts.js";
import type { Pool } from "pg";
import type { Criteria, Candidate, Coverage, PropertySearchBackend } from "./contracts.js";

const fields = {
  bedrooms: "p.bedrooms",
  bathrooms: "p.bathrooms",
  lotSize: "p.lot_size",
  squareFootage: "p.square_footage",
  yearBuilt: "p.year_built",
};

const parking = "p.features#>>'{record,garageType}'";
const street = `(SELECT image_url FROM property_images i WHERE i.property_id=p.id
    AND i.provider='google-share' AND i.image_type='street' AND i.is_primary ORDER BY i.id LIMIT 1)`;
const record = "p.features->'record'";
const walkability = "(p.features#>>'{walkability,score}')::float8";
const projection = `p.id AS "propertyId", l.id AS "listingId", p.formatted_address AS address,
  ${street} AS "streetPreview",
  p.features->'walkability' AS walkability,
  coalesce(p.features->'nearby','{}'::jsonb) AS nearby,
  CASE WHEN ${record} IS NOT NULL THEN
    (${record}) - 'garage' - 'garageType' - 'garageSpaces' ||
      jsonb_build_object('parkingType',${parking},'parkingSpaces',p.features#>'{record,garageSpaces}') END AS record,
  p.city,p.state,p.zip_code AS "zipCode",p.latitude,p.longitude,p.property_type AS "propertyType",
  l.price::float8 AS price,l.hoa_fee::float8 AS "monthlyHoa",p.bedrooms,p.bathrooms::float8 AS bathrooms,
  p.lot_size AS "lotSize",p.square_footage AS "squareFootage",p.year_built AS "yearBuilt",
  l.provider AS source,l.last_seen_at AS "ingestedAt",l.listed_at AS "listedAt",
  s.metadata->>'providerLastSeen' AS "providerLastSeen"`;
const tables = `FROM properties p JOIN listings l ON l.property_id=p.id
  LEFT JOIN property_sources s ON s.property_id=p.id AND s.provider=l.provider
  WHERE l.status='active' AND l.listing_type='sale'`;

export class PostgresSearchBackend implements PropertySearchBackend {
  constructor(private readonly pool: Pool) {}

  async coverage() {
    const result = await this.pool.query<Coverage>(`SELECT city_or_region AS city,state,
      property_count AS count,last_successful_sync_at AS "syncedAt", coverage_notes AS notes,
      (SELECT count(*)::int FROM properties p WHERE p.city=city_or_region AND p.state=market_coverage.state
        AND ${walkability} IS NOT NULL) AS "homesWithWalkability",
      (SELECT count(*)::int FROM properties p WHERE p.city=city_or_region AND p.state=market_coverage.state
        AND p.features ? 'record') AS "propertyRecords",
      (SELECT count(*)::int FROM properties p WHERE p.city=city_or_region AND p.state=market_coverage.state
        AND p.features->'nearby' <> '{}'::jsonb) AS "homesWithNearbyPlaces",
      (SELECT count(DISTINCT p.id)::int FROM properties p JOIN property_images i ON i.property_id=p.id
        WHERE p.city=city_or_region AND p.state=market_coverage.state AND i.provider='google-share' AND i.is_primary) AS "streetPreviews"
      FROM market_coverage WHERE last_successful_sync_at IS NOT NULL ORDER BY city_or_region,state`);
    return result.rows;
  }

  async details(propertyId: string, listingId?: string) {
    const result = await this.pool.query<Candidate>(
      `SELECT ${projection},null AS score ${tables}
      AND p.id=$1 AND ($2::uuid IS NULL OR l.id=$2) ORDER BY l.last_seen_at DESC,l.id LIMIT 1`,
      [propertyId, listingId],
    );
    return result.rows[0] ?? null;
  }

  async findCandidates(input: Criteria) {
    const params: unknown[] = [];
    function bind(value: unknown) {
      params.push(value);
      return "$" + params.length;
    }
    const filters = [
      input.cities.map((m) => `(p.city=${bind(m.city)} AND p.state=${bind(m.state)})`).join(" OR "),
    ];
    for (const [field, op, value] of [
      ["p.zip_code", "=", input.zipCode],
      ["p.property_type", "=", input.propertyType],
      ["l.price", ">=", input.minPrice],
      ["l.price", "<=", input.maxPrice],
      ["p.bedrooms", ">=", input.minBedrooms],
      ["p.bathrooms", ">=", input.minBathrooms],
      ["p.square_footage", ">=", input.minSquareFootage],
      ["p.square_footage", "<=", input.maxSquareFootage],
      ["p.lot_size", ">=", input.minLotSize],
      ["p.year_built", ">=", input.minYearBuilt],
      ["p.year_built", "<=", input.maxYearBuilt],
      ["l.hoa_fee", "<=", input.maxMonthlyHoa],
      [walkability, ">=", input.minWalkabilityIndex],
      ["(p.features#>>'{record,pool}')::boolean", "=", input.hasPool],
      ["(p.features#>>'{record,cooling}')::boolean", "=", input.hasCooling],
    ] as const) {
      if (value !== undefined) filters.push(`${field} ${op} ${bind(value)}`);
    }
    if (input.withPropertyRecord) filters.push(record + " IS NOT NULL");
    if (input.withStreetPreview) filters.push(street + " IS NOT NULL");
    if (input.minGarageSpaces)
      filters.push(`${parking}='Garage' AND p.features#>>'{record,garage}'='true'
      AND (p.features#>>'{record,garageSpaces}')::int >= ${bind(input.minGarageSpaces)}`);
    if (input.radius) {
      const { latitude, longitude, miles } = input.radius;
      filters.push(
        `ST_DWithin(p.point,ST_SetSRID(ST_MakePoint(${bind(longitude)},${bind(latitude)}),4326)::geography,${bind(miles * 1609.344)})`,
      );
    }
    const terms = input.preferences.map(
      (pref) =>
        `CASE WHEN ${fields[pref.field]} >= ${bind(pref.target)}::float8 THEN ${weights[pref.importance]} ELSE 0 END`,
    );
    let max = input.preferences.reduce((sum, p) => sum + weights[p.importance], 0);
    if (input.preferWalkability) {
      const weight = weights[input.preferWalkability];
      max += weight;
      terms.push(`coalesce((${walkability} - 1) / 19 * ${weight}, 0)`);
    }
    for (const pref of input.nearby) {
      const condition = `(p.features->'nearby'->${bind(pref.category)}::text->>'miles')::float8 <= ${bind(pref.maxMiles)}`;
      if (pref.importance === "required") filters.push(condition);
      else {
        max += weights[pref.importance];
        terms.push(`CASE WHEN ${condition} THEN ${weights[pref.importance]} ELSE 0 END`);
      }
    }
    const score = max ? `(${terms.join(" + ")})::float8 / ${max}` : "null::float8";
    const ordering = { relevance: "score DESC", priceAsc: "price ASC", priceDesc: "price DESC" }[input.sort];
    const order = `${ordering} NULLS LAST,"propertyId","listingId"`;
    // Rank the eligible set before limiting. The scalar count survives empty pages.
    const result = await this.pool.query<{ total: number; homes: Candidate[] }>(
      `
      WITH eligible AS (SELECT ${projection},${score} AS score ${tables}
        AND (${filters.join(") AND (")})),
      page AS (SELECT * FROM eligible ORDER BY ${order} LIMIT ${bind(input.limit)} OFFSET ${bind(input.offset)})
      SELECT (SELECT count(*)::int FROM eligible) AS total,
        coalesce(json_agg(page ORDER BY ${order}),'[]') AS homes FROM page`,
      params,
    );
    return result.rows[0]!;
  }
}
