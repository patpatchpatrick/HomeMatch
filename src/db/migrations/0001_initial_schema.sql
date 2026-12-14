CREATE TYPE "public"."image_type" AS ENUM('listing', 'street', 'aerial');--> statement-breakpoint
CREATE TYPE "public"."listing_type" AS ENUM('sale', 'rental');--> statement-breakpoint
CREATE TABLE "amenities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"external_id" text NOT NULL,
	"name" text,
	"category" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"point" geography(Point,4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED,
	"last_synced_at" timestamp with time zone NOT NULL,
	CONSTRAINT "amenities_provider_external_id_unique" UNIQUE("provider","external_id"),
	CONSTRAINT "amenities_coordinates" CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)
);
--> statement-breakpoint
CREATE TABLE "ingestion_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"market_key" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"status" text NOT NULL,
	"requests_attempted" integer DEFAULT 0 NOT NULL,
	"records_received" integer DEFAULT 0 NOT NULL,
	"records_inserted" integer DEFAULT 0 NOT NULL,
	"records_updated" integer DEFAULT 0 NOT NULL,
	"records_skipped" integer DEFAULT 0 NOT NULL,
	"sanitized_error_summary" text
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"external_listing_id" text NOT NULL,
	"listing_type" "listing_type" NOT NULL,
	"status" text NOT NULL,
	"price" numeric(14, 2),
	"currency" text DEFAULT 'USD' NOT NULL,
	"price_period" text,
	"hoa_fee" numeric(12, 2),
	"listed_at" timestamp with time zone,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source_updated_at" timestamp with time zone,
	"source_url" text,
	CONSTRAINT "listings_provider_listing_type_external_listing_id_unique" UNIQUE("provider","listing_type","external_listing_id"),
	CONSTRAINT "listings_property_id_id_unique" UNIQUE("property_id","id"),
	CONSTRAINT "listing_price" CHECK ("listings"."price" >= 0 AND "listings"."currency" = 'USD'),
	CONSTRAINT "listing_period" CHECK (
    ("listings"."listing_type" = 'sale' AND "listings"."price_period" IS NULL) OR
    ("listings"."listing_type" = 'rental' AND "listings"."price_period" IS NOT NULL AND "listings"."price_period" = 'month')
  )
);
--> statement-breakpoint
CREATE TABLE "market_coverage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_key" text NOT NULL,
	"display_name" text NOT NULL,
	"state" text NOT NULL,
	"city_or_region" text NOT NULL,
	"bounds" jsonb,
	"ingestion_status" text NOT NULL,
	"property_count" integer DEFAULT 0 NOT NULL,
	"last_successful_sync_at" timestamp with time zone,
	"coverage_notes" text,
	CONSTRAINT "market_coverage_market_key_unique" UNIQUE("market_key")
);
--> statement-breakpoint
CREATE TABLE "properties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"formatted_address" text NOT NULL,
	"address_line_1" text NOT NULL,
	"address_line_2" text,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"zip_code" text NOT NULL,
	"country" text DEFAULT 'US' NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"point" geography(Point,4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED,
	"property_type" text NOT NULL,
	"bedrooms" integer,
	"bathrooms" numeric(5, 2),
	"square_footage" integer,
	"lot_size" integer,
	"year_built" integer,
	"features" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "properties_us" CHECK ("properties"."country" = 'US'),
	CONSTRAINT "properties_coordinates" CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)
);
--> statement-breakpoint
CREATE TABLE "property_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"listing_id" uuid,
	"provider" text NOT NULL,
	"external_image_id" text NOT NULL,
	"image_url" text NOT NULL,
	"image_type" "image_type" NOT NULL,
	"attribution" text NOT NULL,
	"license" text NOT NULL,
	"captured_at" timestamp with time zone,
	"association_confidence" double precision,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "image_confidence" CHECK ("property_images"."association_confidence" BETWEEN 0 AND 1)
);
--> statement-breakpoint
CREATE TABLE "property_sources" (
	"property_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"external_id" text NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source_updated_at" timestamp with time zone,
	"metadata" jsonb,
	CONSTRAINT "property_sources_provider_external_id_pk" PRIMARY KEY("provider","external_id")
);
--> statement-breakpoint
CREATE TABLE "provider_api_usage" (
	"provider" text NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"requests_attempted" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "provider_api_usage_provider_period_start_pk" PRIMARY KEY("provider","period_start"),
	CONSTRAINT "usage_nonnegative" CHECK ("provider_api_usage"."requests_attempted" >= 0)
);
--> statement-breakpoint
ALTER TABLE "ingestion_runs" ADD CONSTRAINT "ingestion_runs_market_key_market_coverage_market_key_fk" FOREIGN KEY ("market_key") REFERENCES "public"."market_coverage"("market_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_images" ADD CONSTRAINT "property_images_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_images" ADD CONSTRAINT "property_images_property_id_listing_id_listings_property_id_id_fk" FOREIGN KEY ("property_id","listing_id") REFERENCES "public"."listings"("property_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_sources" ADD CONSTRAINT "property_sources_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "amenities_point" ON "amenities" USING gist ("point");--> statement-breakpoint
CREATE INDEX "listings_filter" ON "listings" USING btree ("listing_type","status","price");--> statement-breakpoint
CREATE INDEX "properties_city" ON "properties" USING btree ("state","city");--> statement-breakpoint
CREATE INDEX "properties_zip" ON "properties" USING btree ("zip_code");--> statement-breakpoint
CREATE INDEX "properties_type" ON "properties" USING btree ("property_type");--> statement-breakpoint
CREATE INDEX "properties_beds" ON "properties" USING btree ("bedrooms");--> statement-breakpoint
CREATE INDEX "properties_year" ON "properties" USING btree ("year_built");--> statement-breakpoint
CREATE INDEX "properties_point" ON "properties" USING gist ("point");
