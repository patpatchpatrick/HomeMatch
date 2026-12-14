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
export const criteria = z.strictObject({
  cities: z.array(market).min(1).max(8),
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
        importance: z.enum(["low", "medium", "high"]).default("medium"),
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
export type Coverage = Market & { count: number; syncedAt: string; notes: string };
export type Candidate = Market & {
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
