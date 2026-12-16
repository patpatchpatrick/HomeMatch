import type { Query } from "./contracts.js";
import { weights, type Rule } from "./fields.js";
import { expressions, parking, record, street } from "./field-expressions.js";

type Bind = (value: unknown) => string;
function parameters() {
  const params: unknown[] = [];
  function bind(value: unknown) {
    params.push(value);
    return "$" + params.length;
  }

  return { params, bind };
}

const comparisons = { eq: "=", gte: ">=", lte: "<=" };
const sum = (terms: string[]) => terms.join(" + ") || "0";

function marketScope(input: Query, bind: Bind) {
  const filters = [
    "l.status=" + bind(input.dataset === "sample" || input.dataset === "fixture" ? input.dataset : "active"),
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

  return filters.join(") AND (");
}

function gradeRules(rules: Rule[], bind: Bind) {
  const values = rules.map((r) => expressions[r.field]);
  const grades = rules.map(({ operator, value }, ruleIndex) => {
    const expr = `(${values[ruleIndex]})`;
    if (operator === "unknown") return `(${expr} IS NULL)::int`;
    if (operator === "higher") return `(${expr}-1)/19::float8`;
    return `(${expr} ${comparisons[operator]} ${bind(value)})::int`;
  });

  return { values, grades };
}

function eligibilityAndScore(rules: Rule[]) {
  const failures: string[] = [],
    misses: string[] = [],
    points: string[] = [],
    penalties: string[] = [];
  let maxPreferenceWeight = 0;
  // Count each field over homes meeting every OTHER requirement. A missing
  // grade fails a requirement but is different from a confirmed mismatch.
  const counts = rules.map((rule, ruleIndex) => {
    const grade = `grades[${ruleIndex + 1}]`;
    let scope = "fails=0";
    if (rule.importance === "required") {
      const fails = `(${grade} IS DISTINCT FROM 1)`;
      failures.push(fails + "::int");
      misses.push(`(${grade} IS NOT DISTINCT FROM 0)::int`);
      scope = `(fails=0 OR (fails=1 AND ${fails}))`;
    } else {
      const weight = weights[rule.importance];
      maxPreferenceWeight += weight;
      points.push(`coalesce(${grade},0)*${weight}`);
      if (rule.operator !== "higher") penalties.push(`CASE WHEN ${grade}=0 THEN ${weight} ELSE 0 END`);
    }
    const matched = rule.operator === "higher" ? `${grade} IS NOT NULL` : `${grade}=1`;
    return `json_build_object('otherwiseEligible',count(*) FILTER(WHERE ${scope}),
        'unknown',count(*) FILTER(WHERE ${scope} AND actual->${ruleIndex}='null'::jsonb),
        'confirmedMatches',count(*) FILTER(WHERE ${scope} AND ${matched} AND actual->${ruleIndex}<>'null'::jsonb))`;
  });
  const score = maxPreferenceWeight ? `(${sum(points)})/${maxPreferenceWeight}::float8` : "null::float8";

  return { failures, misses, counts, score, penalties, maxPreferenceWeight };
}

function priceFilter(input: Query, maxPreferenceWeight: number) {
  const { rules } = input;
  // Keep the hard-filter population for coverage and the reversible price view.
  // A review of unknown facts must always include every requested review row.
  const priceView =
    input.sort !== "relevance" && maxPreferenceWeight > 0 && !rules.some((r) => r.operator === "unknown");
  const positiveOnly = priceView && !input.includeAllByPrice;
  const unknowns = rules.flatMap((r, ruleIndex) =>
    r.importance === "required" ? [] : [`grades[${ruleIndex + 1}] IS NULL`],
  );
  const priceStats = priceView
    ? `(SELECT json_build_object(
      'eligible',count(*), 'positive',count(*) FILTER (WHERE score > 0),
      'unverified',count(*) FILTER (WHERE ${unknowns.join(" AND ")})) FROM eligible)`
    : "null";

  return { positiveOnly, priceStats };
}

function selectPage(input: Query, bind: Bind, propertyIds?: string[]) {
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

  return { pageSql, order };
}

export const projection = `p.id AS "propertyId", l.id AS "listingId", p.formatted_address AS address,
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
export const joins = `FROM properties p JOIN listings l ON l.property_id=p.id
  LEFT JOIN property_sources s ON s.property_id=p.id AND s.provider=l.provider`;

export function buildSearchQuery(input: Query, propertyIds?: string[]) {
  const { params, bind } = parameters();
  const scope = marketScope(input, bind);
  const { values, grades } = gradeRules(input.rules, bind);
  const { failures, misses, counts, score, penalties, maxPreferenceWeight } = eligibilityAndScore(
    input.rules,
  );
  const { positiveOnly, priceStats } = priceFilter(input, maxPreferenceWeight);
  const { pageSql, order } = selectPage(input, bind, propertyIds);
  // Rank and count across the full scope. Only project details for this page.
  const text = `
      WITH measured AS (
        SELECT p.id AS "propertyId",l.id AS "listingId",l.price::float8 AS price,
          jsonb_build_array(${values.join(",")}) AS actual, ARRAY[${grades.join(",")}]::float8[] AS grades
        FROM properties p JOIN listings l ON l.property_id=p.id
        WHERE l.listing_type='sale' AND (${scope})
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
        json_build_array(${counts.join(",")}) AS stats FROM checked`;
  return { text, values: params };
}
