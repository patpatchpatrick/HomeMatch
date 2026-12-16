import type { Market } from "../domain/property.js";
import type { Rule, Destination } from "./fields.js";
import type { Criteria } from "./schema.js";

export type Query = Pick<
  Criteria,
  | "cities"
  | "dataset"
  | "zipCode"
  | "radius"
  | "withPropertyRecord"
  | "withStreetPreview"
  | "sort"
  | "includeAllByPrice"
  | "offset"
  | "limit"
> & { rules: Rule[] };
export type PriceFit = { eligible: number; positive: number; unverified: number };
export type FieldCoverage = Rule & {
  otherwiseEligible: number;
  known: number;
  unknown: number;
  confirmedMatches: number;
  confirmedFailures: number;
};
export type Evaluation = { actual: string | number | boolean | null; satisfaction: number | null };
export type Ranked = Candidate & { homeNumber: number; evaluations: Evaluation[]; missWeight: number };
export type Coverage = Market & {
  dataset: "real" | "sample" | "fixture";
  knownByField: Partial<Record<Rule["field"], number>>;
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
  fixture: boolean;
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
  findCandidates(
    input: Query,
    propertyIds?: string[],
  ): Promise<{
    total: number;
    homes: Ranked[];
    fieldCoverage: FieldCoverage[];
    unresolved: number;
    priceFit: PriceFit | null;
  }>;
  details(propertyId: string, listingId?: string): Promise<Candidate | null>;
}
