import type { Field } from "./fields.js";
import { buildSearchQuery, joins, projection } from "./query-builder.js";
import { expressions, walkability } from "./field-expressions.js";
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
type Counts = Pick<FieldCoverage, "otherwiseEligible" | "unknown" | "confirmedMatches">;
type Row = Candidate & {
  homeNumber: number | null;
  actual: Ranked["evaluations"][number]["actual"][];
  grades: (number | null)[];
  missWeight: number;
};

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
    const { rules } = input;
    const result = await this.pool.query<{
      total: number;
      homes: Row[];
      stats: Counts[];
      unresolved: number;
      priceFit: PriceFit | null;
    }>(buildSearchQuery(input, propertyIds));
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
