import { sql } from "drizzle-orm";
import {
  boolean, check, customType, doublePrecision, foreignKey, index, integer, jsonb,
  numeric, pgEnum, pgTable, primaryKey, text, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const instant = (name: string) => timestamp(name, { withTimezone: true });
const seen = () => ({
  firstSeenAt: instant("first_seen_at").notNull().defaultNow(),
  lastSeenAt: instant("last_seen_at").notNull().defaultNow(),
  sourceUpdatedAt: instant("source_updated_at"),
});
const geography = customType<{ data: string }>({ dataType: () => "geography(Point,4326)" });
const location = () => ({
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  point: geography("point").generatedAlwaysAs(
    sql`ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography`,
  ),
});
const validCoordinates = sql`latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180`;

export const properties = pgTable("properties", {
  id: id(),
  formattedAddress: text("formatted_address").notNull(),
  addressLine1: text("address_line_1").notNull(),
  addressLine2: text("address_line_2"),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zipCode: text("zip_code").notNull(),
  country: text("country").notNull().default("US"),
  ...location(),
  propertyType: text("property_type").notNull(),
  bedrooms: integer("bedrooms"),
  bathrooms: numeric("bathrooms", { precision: 5, scale: 2 }),
  squareFootage: integer("square_footage"),
  lotSize: integer("lot_size"),
  yearBuilt: integer("year_built"),
  features: jsonb("features"),
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
}, t => [
  check("properties_us", sql`${t.country} = 'US'`),
  check("properties_coordinates", validCoordinates),
  index("properties_city").on(t.state, t.city),
  index("properties_zip").on(t.zipCode),
  index("properties_type").on(t.propertyType),
  index("properties_beds").on(t.bedrooms),
  index("properties_year").on(t.yearBuilt),
  index("properties_point").using("gist", t.point),
]);

const propertyId = () => uuid("property_id").notNull().references(() => properties.id);
export const propertySources = pgTable("property_sources", {
  propertyId: propertyId(),
  provider: text("provider").notNull(),
  externalId: text("external_id").notNull(),
  ...seen(),
  metadata: jsonb("metadata"),
}, t => [primaryKey({ columns: [t.provider, t.externalId] })]);

export const listingType = pgEnum("listing_type", ["sale", "rental"]);
export const listings = pgTable("listings", {
  id: id(),
  propertyId: propertyId(),
  provider: text("provider").notNull(),
  externalListingId: text("external_listing_id").notNull(),
  listingType: listingType("listing_type").notNull(),
  status: text("status").notNull(),
  price: numeric("price", { precision: 14, scale: 2 }),
  currency: text("currency").notNull().default("USD"),
  pricePeriod: text("price_period"),
  hoaFee: numeric("hoa_fee", { precision: 12, scale: 2 }),
  listedAt: instant("listed_at"),
  ...seen(),
  sourceUrl: text("source_url"),
}, t => [
  unique().on(t.provider, t.listingType, t.externalListingId),
  unique().on(t.propertyId, t.id),
  check("listing_price", sql`${t.price} >= 0 AND ${t.currency} = 'USD'`),
  check("listing_period", sql`
    (${t.listingType} = 'sale' AND ${t.pricePeriod} IS NULL) OR
    (${t.listingType} = 'rental' AND ${t.pricePeriod} IS NOT NULL AND ${t.pricePeriod} = 'month')
  `),
  index("listings_filter").on(t.listingType, t.status, t.price),
]);

export const imageType = pgEnum("image_type", ["listing", "street", "aerial"]);
export const propertyImages = pgTable("property_images", {
  id: id(),
  propertyId: propertyId(),
  listingId: uuid("listing_id"),
  provider: text("provider").notNull(),
  externalImageId: text("external_image_id").notNull(),
  imageUrl: text("image_url").notNull(),
  imageType: imageType("image_type").notNull(),
  attribution: text("attribution").notNull(),
  license: text("license").notNull(),
  capturedAt: instant("captured_at"),
  associationConfidence: doublePrecision("association_confidence"),
  isPrimary: boolean("is_primary").notNull().default(false),
  createdAt: instant("created_at").notNull().defaultNow(),
}, t => [
  foreignKey({ columns: [t.propertyId, t.listingId], foreignColumns: [listings.propertyId, listings.id] }),
  index("images_primary_street").on(t.propertyId, t.id).where(sql`${t.imageType} = 'street' AND ${t.isPrimary}`),
  index("images_listing").on(t.listingId).where(sql`${t.imageType} = 'listing'`),
  check("image_confidence", sql`${t.associationConfidence} BETWEEN 0 AND 1`),
]);

export const amenities = pgTable("amenities", {
  id: id(),
  provider: text("provider").notNull(),
  externalId: text("external_id").notNull(),
  name: text("name"),
  category: text("category").notNull(),
  ...location(),
  lastSyncedAt: instant("last_synced_at").notNull(),
}, t => [
  unique().on(t.provider, t.externalId),
  check("amenities_coordinates", validCoordinates),
  index("amenities_point").using("gist", t.point),
]);

export const marketCoverage = pgTable("market_coverage", {
  id: id(),
  marketKey: text("market_key").notNull().unique(),
  displayName: text("display_name").notNull(),
  state: text("state").notNull(),
  cityOrRegion: text("city_or_region").notNull(),
  bounds: jsonb("bounds"),
  ingestionStatus: text("ingestion_status").notNull(),
  propertyCount: integer("property_count").notNull().default(0),
  lastSuccessfulSyncAt: instant("last_successful_sync_at"),
  coverageNotes: text("coverage_notes"),
});

const counter = (name: string) => integer(name).notNull().default(0);
export const ingestionRuns = pgTable("ingestion_runs", {
  id: id(),
  provider: text("provider").notNull(),
  marketKey: text("market_key").notNull().references(() => marketCoverage.marketKey),
  startedAt: instant("started_at").notNull().defaultNow(),
  completedAt: instant("completed_at"),
  status: text("status").notNull(),
  requestsAttempted: counter("requests_attempted"),
  recordsReceived: counter("records_received"),
  recordsInserted: counter("records_inserted"),
  recordsUpdated: counter("records_updated"),
  recordsSkipped: counter("records_skipped"),
  sanitizedErrorSummary: text("sanitized_error_summary"),
});

export const providerApiUsage = pgTable("provider_api_usage", {
  provider: text("provider").notNull(),
  periodStart: instant("period_start").notNull(),
  requestsAttempted: counter("requests_attempted"),
}, t => [
  primaryKey({ columns: [t.provider, t.periodStart] }),
  check("usage_nonnegative", sql`${t.requestsAttempted} >= 0`),
]);
