import { weights, type Field } from "./fields.js";
import type { Pool } from "pg";
import type {
  Query,
  PriceFit,
  Ranked,
  FieldCoverage,
  Candidate,
  Coverage,
  PropertySearchBackend,
} from "./contracts.js";

const parking = "p.features#>>'{record,garageType}'";
const street = `(SELECT image_url FROM property_images i WHERE i.property_id=p.id
    AND i.provider='google-share' AND i.image_type='street' AND i.is_primary ORDER BY i.id LIMIT 1)`;
const record = "p.features->'record'";
const walkability = "(p.features#>>'{walkability,score}')::float8";
// Only these server-owned expressions and predicates can become SQL.
const patio = "p.features#>>'{record,patio}'";
const expressions: Record<Field, string> = {
  price: "l.price::float8",
  bedrooms: "p.bedrooms",
  bathrooms: "p.bathrooms::float8",
  propertyType: "p.property_type",
  squareFootage: "p.square_footage",
  lotSize: "p.lot_size",
  yearBuilt: "p.year_built",
  monthlyHoa: "l.hoa_fee::float8",
  pool: "(p.features#>>'{record,pool}')::boolean",
  cooling: "(p.features#>>'{record,cooling}')::boolean",
  garageSpaces: `CASE WHEN ${parking}='Garage' AND p.features#>>'{record,garage}'='true'
 THEN (p.features#>>'{record,garageSpaces}')::int WHEN p.features#>>'{record,garage}'='false' THEN 0 END`,
  patio: `CASE WHEN 'Patio'=ANY(string_to_array(${patio},', ')) THEN true WHEN ${patio}='None' THEN false END`,
  photos: "EXISTS (SELECT 1 FROM property_images i WHERE i.listing_id=l.id AND i.image_type='listing')",
  walkability,
  park: "(p.features#>>'{nearby,park,miles}')::float8",
  grocery: "(p.features#>>'{nearby,grocery,miles}')::float8",
  cafe: "(p.features#>>'{nearby,cafe,miles}')::float8",
  restaurant: "(p.features#>>'{nearby,restaurant,miles}')::float8",
  trailhead: "(p.features#>>'{nearby,trailhead,miles}')::float8",
};
// A nearby café says nothing about trailhead evidence. Count known false values too.
const evidenceFields: Field[] = [
  "park",
  "grocery",
  "cafe",
  "restaurant",
  "trailhead",
  "pool",
  "garageSpaces",
  "cooling",
  "patio",
];
const knownByField = evidenceFields.map((field) => `'${field}',count(${expressions[field]})`).join(", ");
const comparisons = { eq: "=", gte: ">=", lte: "<=" };
const sum = (terms: string[]) => terms.join(" + ") || "0";
type Counts = Pick<FieldCoverage, "otherwiseEligible" | "unknown" | "confirmedMatches">;
type Row = Candidate & {
  homeNumber: number | null;
  actual: Ranked["evaluations"][number]["actual"][];
  grades: (number | null)[];
  missWeight: number;
};

const projection = `p.id AS "propertyId", l.id AS "listingId", p.formatted_address AS address,
  (l.status='fixture') AS fixture, (l.status='sample') AS sample, ${street} AS "streetPreview",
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
const joins = `FROM properties p JOIN listings l ON l.property_id=p.id
  LEFT JOIN property_sources s ON s.property_id=p.id AND s.provider=l.provider`;
const tables = `${joins} WHERE l.status IN ('active','sample','fixture') AND l.listing_type='sale'`;

export class PostgresSearchBackend implements PropertySearchBackend {
  constructor(private readonly pool: Pool) {}

  async coverage() {
    const result = await this.pool.query<Coverage>(`
      WITH media AS (
        SELECT property_id, bool_or(image_type='listing') AS photos,
          bool_or(provider='google-share' AND image_type='street' AND is_primary) AS street
        FROM property_images GROUP BY property_id
      )
      SELECT m.city_or_region AS city,m.state,
        CASE WHEN m.ingestion_status IN ('fixture','sample') THEN m.ingestion_status ELSE 'real' END AS dataset,
        m.property_count AS count,m.last_successful_sync_at AS "syncedAt",m.coverage_notes AS notes,
        json_build_object(${knownByField}) AS "knownByField",
        count(*) FILTER (WHERE i.photos)::int AS "homesWithPhotos",
        count(*) FILTER (WHERE i.street)::int AS "streetPreviews",
        count(*) FILTER (WHERE ${walkability} IS NOT NULL)::int AS "homesWithWalkability",
        count(*) FILTER (WHERE p.features ? 'record')::int AS "propertyRecords",
        count(*) FILTER (WHERE p.features->'nearby' <> '{}'::jsonb)::int AS "homesWithNearbyPlaces",
        count(*) FILTER (WHERE l.property_id IS NOT NULL)::int AS "homesWithMonthlyHoa"
      FROM market_coverage m
      LEFT JOIN properties p ON p.city=m.city_or_region AND p.state=m.state
      LEFT JOIN media i ON i.property_id=p.id
      LEFT JOIN (SELECT DISTINCT property_id FROM listings
        WHERE listing_type='sale' AND status IN ('active','sample','fixture') AND hoa_fee IS NOT NULL) l ON l.property_id=p.id
      WHERE m.last_successful_sync_at IS NOT NULL GROUP BY m.id ORDER BY m.city_or_region,m.state`);
    return result.rows;
  }

  // Only load media for the requested page, never the entire eligible set.
  private async attachPhotos(homes: Candidate[]) {
    if (!homes.length) return;
    const byListing = new Map(
      homes.map((h) => {
        h.photos = [];
        return [h.listingId, h] as const;
      }),
    );
    const images = await this.pool.query<{ listing_id: string; image_url: string }>(
      `
      SELECT listing_id,image_url FROM property_images
      WHERE listing_id=ANY($1::uuid[]) AND image_type='listing'
      ORDER BY listing_id,is_primary DESC,external_image_id`,
      [[...byListing.keys()]],
    );
    for (const row of images.rows) byListing.get(row.listing_id)?.photos.push(row.image_url);
  }
  async details(propertyId: string, listingId?: string) {
    const result = await this.pool.query<Candidate>(
      `SELECT ${projection},null AS score ${tables}
      AND p.id=$1 AND ($2::uuid IS NULL OR l.id=$2) ORDER BY l.last_seen_at DESC,l.id LIMIT 1`,
      [propertyId, listingId],
    );
    await this.attachPhotos(result.rows);
    return result.rows[0] ?? null;
  }

  async findCandidates(input: Query, propertyIds?: string[]) {
    const params: unknown[] = [];
    function bind(value: unknown) {
      params.push(value);
      return "$" + params.length;
    }
    const filters = [
      "l.status=" +
        bind(input.dataset === "sample" || input.dataset === "fixture" ? input.dataset : "active"),
      input.cities.map((m) => `(p.city=${bind(m.city)} AND p.state=${bind(m.state)})`).join(" OR "),
    ];
    if (input.zipCode) filters.push("p.zip_code=" + bind(input.zipCode));
    if (input.withPropertyRecord) filters.push(record + " IS NOT NULL");
    if (input.withStreetPreview) filters.push(street + " IS NOT NULL");
    if (input.radius) {
      const { latitude, longitude, miles } = input.radius;
      filters.push(
        `ST_DWithin(p.point,ST_SetSRID(ST_MakePoint(${bind(longitude)},${bind(latitude)}),4326)::geography,${bind(miles * 1609.344)})`,
      );
    }
    const { rules } = input;
    const values = rules.map((r) => expressions[r.field]);
    const grades = rules.map(({ operator, value }, i) => {
      const expr = `(${values[i]})`;
      if (operator === "unknown") return `(${expr} IS NULL)::int`;
      if (operator === "higher") return `(${expr}-1)/19::float8`;
      return `(${expr} ${comparisons[operator]} ${bind(value)})::int`;
    });
    const failures: string[] = [],
      misses: string[] = [],
      points: string[] = [],
      penalties: string[] = [];
    let max = 0;
    // Count each field over homes meeting every OTHER requirement. A missing
    // grade fails a requirement but is different from a confirmed mismatch.
    const counts = rules.map((rule, i) => {
      const grade = `grades[${i + 1}]`;
      let scope = "fails=0";
      if (rule.importance === "required") {
        const fails = `(${grade} IS DISTINCT FROM 1)`;
        failures.push(fails + "::int");
        misses.push(`(${grade} IS NOT DISTINCT FROM 0)::int`);
        scope = `(fails=0 OR (fails=1 AND ${fails}))`;
      } else {
        const weight = weights[rule.importance];
        max += weight;
        points.push(`coalesce(${grade},0)*${weight}`);
        if (rule.operator !== "higher") penalties.push(`CASE WHEN ${grade}=0 THEN ${weight} ELSE 0 END`);
      }
      const matched = rule.operator === "higher" ? `${grade} IS NOT NULL` : `${grade}=1`;
      return `json_build_object('otherwiseEligible',count(*) FILTER(WHERE ${scope}),
        'unknown',count(*) FILTER(WHERE ${scope} AND actual->${i}='null'::jsonb),
        'confirmedMatches',count(*) FILTER(WHERE ${scope} AND ${matched} AND actual->${i}<>'null'::jsonb))`;
    });
    const score = max ? `(${sum(points)})/${max}::float8` : "null::float8";
    // Keep the hard-filter population for coverage and the reversible price view.
    // A review of unknown facts must always include every requested review row.
    const priceView = input.sort !== "relevance" && max > 0 && !rules.some((r) => r.operator === "unknown");
    const positiveOnly = priceView && !input.includeAllByPrice;
    const unknowns = rules.flatMap((r, i) =>
      r.importance === "required" ? [] : [`grades[${i + 1}] IS NULL`],
    );
    const priceStats = priceView
      ? `(SELECT json_build_object(
      'eligible',count(*), 'positive',count(*) FILTER (WHERE score > 0),
      'unverified',count(*) FILTER (WHERE ${unknowns.join(" AND ")})) FROM eligible)`
      : "null";
    const sorting = {
      relevance: 'score DESC NULLS LAST,"missWeight"',
      priceAsc: "price ASC NULLS LAST",
      priceDesc: "price DESC NULLS LAST",
    };
    const order = `${sorting[input.sort]},"propertyId","listingId"`;
    // Number the full ranked set only for comparisons. IDs may span several pages.
    // One extra row lets the service reject an ambiguous property with multiple listings.
    const pageSql = propertyIds
      ? `SELECT * FROM (SELECT *, row_number() OVER (ORDER BY ${order})::int AS "homeNumber" FROM visible) numbered
          WHERE "propertyId" = ANY(${bind(propertyIds)}::uuid[]) LIMIT ${bind(propertyIds.length + 1)}`
      : `SELECT *, null::int AS "homeNumber" FROM visible ORDER BY ${order} LIMIT ${bind(input.limit)} OFFSET ${bind(input.offset)}`;
    // Rank and count across the full scope. Only project details for this page.
    const result = await this.pool.query<{
      total: number;
      homes: Row[];
      stats: Counts[];
      unresolved: number;
      priceFit: PriceFit | null;
    }>(
      `
      WITH measured AS (
        SELECT p.id AS "propertyId",l.id AS "listingId",l.price::float8 AS price,
          jsonb_build_array(${values.join(",")}) AS actual, ARRAY[${grades.join(",")}]::float8[] AS grades
        FROM properties p JOIN listings l ON l.property_id=p.id
        WHERE l.listing_type='sale' AND (${filters.join(") AND (")})
      ), checked AS (
        SELECT *,${sum(failures)} AS fails,${sum(misses)} AS misses FROM measured
      ), eligible AS (
        SELECT *,${score} AS score,${sum(penalties)} AS "missWeight" FROM checked WHERE fails=0
      ), visible AS (
        SELECT * FROM eligible ${positiveOnly ? "WHERE score > 0" : ""}
      ), page AS (
        ${pageSql}
      ), details AS (
        SELECT ${projection},q.actual,q.grades,q.score,q."missWeight",q."homeNumber" ${joins} JOIN page q ON q."listingId"=l.id
      )
      SELECT (SELECT count(*)::int FROM visible) AS total, ${priceStats} AS "priceFit",
        coalesce((SELECT json_agg(details ORDER BY ${order}) FROM details),'[]') AS homes,
        count(*) FILTER(WHERE fails>0 AND misses=0)::int AS unresolved,
        json_build_array(${counts.join(",")}) AS stats FROM checked`,
      params,
    );
    const { total, homes: page, stats, unresolved, priceFit } = result.rows[0]!;
    const homes = page.map(({ actual, grades, homeNumber, ...home }, index) => ({
      ...home,
      homeNumber: homeNumber ?? input.offset + index + 1,
      evaluations: grades.map((satisfaction, i) => ({ actual: actual[i]!, satisfaction })),
    }));
    const fieldCoverage = stats.map((counts, i) => {
      const known = counts.otherwiseEligible - counts.unknown;
      return { ...rules[i]!, ...counts, known, confirmedFailures: known - counts.confirmedMatches };
    });
    await this.attachPhotos(homes);
    return { total, homes, fieldCoverage, unresolved, priceFit };
  }
}
