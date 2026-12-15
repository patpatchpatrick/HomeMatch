import { z } from "zod";
import { homeTypes, type Market } from "../domain/property.js";

const count = z.int().min(0).max(100000000);
const year = z.int().min(1600).max(2200);
const market = z.strictObject({
  city: z.string().trim().min(1).max(80),
  state: z
    .string()
    .trim()
    .regex(/^[a-zA-Z]{2}$/),
});
const limitations = z.array(z.string().trim().min(1).max(100)).max(8).default([]);
export const destinations = ["park", "grocery", "restaurant", "cafe", "trailhead"] as const;
export type Destination = (typeof destinations)[number];
const miles = z.number().positive().max(2);
const priority = z.enum(["low", "medium", "high"]).default("medium");
export const criteria = z.strictObject({
  cities: z.array(market).min(1).max(8),
  dataset: z.enum(["real", "sample"]).optional(),
  listingType: z.enum(["sale", "rental"]).default("sale"),
  zipCode: z
    .string()
    .regex(/^\d{5}$/)
    .optional(),
  propertyType: z.enum(homeTypes).optional(),
  minPrice: count.optional(),
  maxPrice: count.optional(),
  minBedrooms: count.optional(),
  minBathrooms: z.number().min(0).max(100).optional(),
  minSquareFootage: count.optional(),
  maxSquareFootage: count.optional(),
  minLotSize: count.optional(),
  minYearBuilt: year.optional(),
  maxYearBuilt: year.optional(),
  maxMonthlyHoa: count.optional(),
  hasPool: z.boolean().optional(),
  hasCooling: z.boolean().optional(),
  minGarageSpaces: z.int().positive().max(50).optional(),
  minWalkabilityIndex: z.number().min(1).max(20).optional(),
  preferWalkability: z.enum(["low", "medium", "high"]).optional(),
  withPropertyRecord: z.literal(true).optional(),
  withStreetPreview: z.literal(true).optional(),
  nearby: z
    .array(
      z.strictObject({
        category: z.enum(destinations),
        maxMiles: miles,
        importance: z.union([z.literal("required"), priority]).default("medium"),
      }),
    )
    .max(5)
    .default([]),
  radius: z
    .strictObject({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      miles: z.number().positive().max(200),
    })
    .optional(),
  preferences: z
    .array(
      z.strictObject({
        field: z.enum(["bedrooms", "lotSize", "yearBuilt", "squareFootage", "bathrooms"]),
        target: z.number().positive().max(100000000),
        importance: priority,
        proxyFor: z.enum(["office space", "yard space", "less renovation"]).optional(),
      }),
    )
    .max(6)
    .default([]),
  unsupportedRequirements: limitations,
  unsupportedPreferences: limitations,
  sort: z.enum(["relevance", "priceAsc", "priceDesc"]).default("relevance"),
  limit: z.int().min(1).max(12).default(6),
  offset: z.int().min(0).max(10000).default(0),
});

export type Criteria = z.infer<typeof criteria>;
export type Coverage = Market & {
  dataset: "real" | "sample";
  homesWithPhotos: number;
  homesWithMonthlyHoa: number;
  count: number;
  syncedAt: string;
  notes: string;
  propertyRecords: number;
  homesWithNearbyPlaces: number;
  streetPreviews: number;
  homesWithWalkability: number;
};
export type Candidate = Market & {
  sample: boolean;
  photos: string[];
  walkability: { source: string; blockGroup: string; score: number; retrievedAt: string } | null;
  record: {
    observedAt: string;
    source: string;
    pool?: boolean | null;
    poolType?: string;
    patio?: string;
    heating?: string;
    roof?: string;
    rooms?: number;
    cooling?: boolean | null;
    coolingType?: string | null;
    parkingType?: string | null;
    parkingSpaces?: number | null;
  } | null;
  nearby: Partial<Record<Destination, { name: string; miles: number; osmId: string; asOf: string }>>;
  streetPreview: string | null;
  propertyId: string;
  listingId: string;
  address: string;
  price: number | null;
  propertyType: string;
  zipCode: string;
  latitude: number;
  longitude: number;
  bedrooms: number | null;
  bathrooms: number | null;
  lotSize: number | null;
  yearBuilt: number | null;
  squareFootage: number | null;
  monthlyHoa: number | null;
  source: string;
  ingestedAt: string;
  listedAt: string | null;
  providerLastSeen: string | null;
  score: number | null;
};
export interface PropertySearchBackend {
  coverage(): Promise<Coverage[]>;
  findCandidates(input: Criteria): Promise<{ total: number; homes: Candidate[] }>;
  details(propertyId: string, listingId?: string): Promise<Candidate | null>;
}
export const weights = { low: 1, medium: 2, high: 3 };
